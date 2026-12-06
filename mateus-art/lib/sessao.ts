/* Portaria do painel. Uma senha só, do dono do site.

   A senha nunca é comparada em texto: o cookie é um HMAC do horário com a
   senha como chave. Sem a senha, ninguém forja o cookie; se a senha mudar,
   o HMAC muda e os cookies antigos morrem sozinhos. */

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "artista";
const VALIDADE_MS = 1000 * 60 * 60 * 24 * 30; // 30 dias

function segredo(): string {
  return process.env.ADMIN_SENHA ?? "";
}

/** true quando o painel está destrancado nesta sessão. */
export async function estaLogado(): Promise<boolean> {
  const senha = segredo();
  if (!senha) return false; // sem senha configurada, o painel fica fechado
  const jarro = await cookies();
  const bruto = jarro.get(COOKIE)?.value;
  if (!bruto) return false;
  const [quando, assinatura] = bruto.split(".");
  if (!quando || !assinatura) return false;
  if (Date.now() - Number(quando) > VALIDADE_MS) return false;
  return iguais(assinatura, assinar(quando));
}

function assinar(quando: string): string {
  return createHmac("sha256", segredo()).update(quando).digest("hex");
}

function iguais(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** Confere a senha digitada e, se for a certa, devolve o valor do cookie. */
export function conferirSenha(tentativa: string): { cookie: string } | null {
  const senha = segredo();
  if (!senha) return null;
  const a = Buffer.from(String(tentativa ?? ""));
  const b = Buffer.from(senha);
  if (a.length !== b.length) return null;
  if (!timingSafeEqual(a, b)) return null;
  const quando = String(Date.now());
  return { cookie: `${quando}.${assinar(quando)}` };
}

export const MAX_IDADE = Math.floor(VALIDADE_MS / 1000);
