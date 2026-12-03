// Sessão do dono.
//
// Senha guardada como bcrypt no banco; a sessão é um token aleatório cujo
// HASH fica no banco e cujo valor cru vive num cookie httpOnly. Assim, quem
// ler o banco não consegue se passar por ele.

import "server-only";
import { cookies } from "next/headers";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { configurada, sql, upsert } from "./supa";

export const COOKIE = "estudio_sessao";
const DIAS = 30;

export function hashToken(t: string): string {
  return createHash("sha256").update(t).digest("hex");
}

export function novoToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Código de recuperação legível: 4 grupos de 4, sem letras ambíguas. */
export function novoCodigo(): string {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const grupos: string[] = [];
  for (let g = 0; g < 4; g++) {
    let g4 = "";
    for (let i = 0; i < 4; i++) g4 += alfabeto[randomInt(alfabeto.length)];
    grupos.push(g4);
  }
  return grupos.join("-");
}

export function normalizarCodigo(c: string): string {
  return c.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export async function existeDono(): Promise<boolean> {
  if (!configurada()) return false;
  const linhas = await sql<{ id: number }>("dono", { colunas: "id", filtros: "id=eq.1" });
  return linhas.length > 0;
}

export async function criarDono(senha: string): Promise<string> {
  const recuperacao = novoCodigo();
  await upsert("dono", {
    id: 1,
    nome: "Marcelo",
    senha_hash: await bcrypt.hash(senha, 11),
    recuperacao_hash: await bcrypt.hash(normalizarCodigo(recuperacao), 11),
    recuperacao_usada_em: null,
    atualizado_em: new Date().toISOString(),
  });
  return recuperacao;
}

export async function conferirSenha(senha: string): Promise<boolean> {
  const linhas = await sql<{ senha_hash: string }>("dono", {
    colunas: "senha_hash",
    filtros: "id=eq.1",
  });
  const hash = linhas[0]?.senha_hash;
  if (!hash) return false;
  return bcrypt.compare(senha, hash);
}

export async function trocarSenhaComCodigo(
  senhaNova: string,
  codigo: string,
): Promise<string | null> {
  const linhas = await sql<{ recuperacao_hash: string; recuperacao_usada_em: string | null }>(
    "dono",
    { colunas: "recuperacao_hash,recuperacao_usada_em", filtros: "id=eq.1" },
  );
  const d = linhas[0];
  if (!d?.recuperacao_hash) return null;
  // código já usado não vale de novo
  if (d.recuperacao_usada_em) return null;
  const ok = await bcrypt.compare(normalizarCodigo(codigo), d.recuperacao_hash);
  if (!ok) return null;

  const novo = novoCodigo();
  await sql("dono", {
    metodo: "PATCH",
    filtros: "id=eq.1",
    colunas: "id",
    corpo: {
      senha_hash: await bcrypt.hash(senhaNova, 11),
      recuperacao_hash: await bcrypt.hash(normalizarCodigo(novo), 11),
      recuperacao_usada_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString(),
    },
  });
  return novo;
}

// ---------------- sessão ----------------

export async function abrirSessao(): Promise<string> {
  const token = novoToken();
  await upsert("sessao", {
    token_hash: hashToken(token),
    expira_em: new Date(Date.now() + DIAS * 86400000).toISOString(),
  });
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DIAS * 86400,
  });
  return token;
}

export async function fecharSessao(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    await sql("sessao", {
      metodo: "DELETE",
      filtros: `token_hash=eq.${hashToken(token)}`,
      colunas: "id",
    });
  }
  jar.delete(COOKIE);
}

/** A sessão do cookie é válida? Devolve também o token para renovar. */
export async function sessaoAtual(): Promise<boolean> {
  if (!configurada()) return false;
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return false;
  const linhas = await sql<{ id: string; expira_em: string }>("sessao", {
    colunas: "id,expira_em",
    filtros: `token_hash=eq.${hashToken(token)}`,
  });
  const s = linhas[0];
  if (!s) return false;
  if (new Date(s.expira_em).getTime() < Date.now()) {
    await sql("sessao", { metodo: "DELETE", filtros: `id=eq.${s.id}`, colunas: "id" });
    return false;
  }
  return true;
}

/** Comparação em tempo constante, para o caso de comparar tokens à mão. */
export function iguais(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

// ---------------- freio de força bruta ----------------

export async function podeTentar(ip: string): Promise<boolean> {
  const desde = new Date(Date.now() - 15 * 60000).toISOString();
  const linhas = await sql<{ id: number }>("tentativa", {
    colunas: "id",
    filtros: `ip=eq.${encodeURIComponent(ip)}&sucesso=eq.false&criado_em=gte.${desde}`,
  });
  return linhas.length < 8;
}

export async function registrarTentativa(ip: string, sucesso: boolean): Promise<void> {
  try {
    await sql("tentativa", {
      metodo: "POST",
      colunas: "id",
      corpo: { ip, sucesso },
      prefer: "return=minimal",
    });
  } catch {
    /* o freio nunca derruba o login */
  }
}
