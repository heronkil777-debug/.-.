/* Quem é quem.

   Sem usuário e senha: o mestre entra por um código e cada jogador entra por um
   link/código só dele. O cookie guarda apenas "sou o mestre desta sessão" ou
   "sou o personagem X" — nunca a chave do banco.
*/

import { cookies } from "next/headers";
import { buscarUm, configurado } from "./servidor/supa";

export const COOKIE = "mesa";
const VALIDADE = 60 * 60 * 24 * 180; // 180 dias: uma campanha dura mais que isso

export type Papel =
  | { tipo: "mestre" }
  | { tipo: "jogador"; personagem: string }
  | { tipo: "convidado" };

export function podeEntrar(): boolean {
  return configurado;
}

export async function lerPapel(): Promise<Papel | null> {
  if (!configurado) return null;
  const jar = await cookies();
  const bruto = jar.get(COOKIE)?.value;
  if (!bruto) return null;
  try {
    const dado = JSON.parse(Buffer.from(bruto, "base64url").toString("utf8")) as Papel;
    if (dado.tipo === "mestre" || dado.tipo === "convidado") return dado;
    if (dado.tipo === "jogador" && dado.personagem) return dado;
    return null;
  } catch {
    return null;
  }
}

export async function gravarPapel(papel: Papel): Promise<void> {
  const jar = await cookies();
  jar.set(COOKIE, Buffer.from(JSON.stringify(papel)).toString("base64url"), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: VALIDADE,
  });
}

export async function sair(): Promise<void> {
  const jar = await cookies();
  jar.delete(COOKIE);
}

/** A campanha da mesa (por enquanto, uma mesa só). */
export async function campanhaDaMesa(): Promise<{ id: string; nome: string } | null> {
  if (!configurado) return null;
  const c = await buscarUm<{ id: string; nome: string }>(
    "campanha?select=id,nome&order=criado_em.asc&limit=1",
  );
  return c;
}

/** A mesma campanha, com os códigos (só para quem já é da mesa). */
export async function campanhaComCodigos(): Promise<{
  id: string;
  nome: string;
  codigo_mestre: string;
  codigo_convite: string;
} | null> {
  if (!configurado) return null;
  return buscarUm<{ id: string; nome: string; codigo_mestre: string; codigo_convite: string }>(
    "campanha?select=id,nome,codigo_mestre,codigo_convite&order=criado_em.asc&limit=1",
  );
}

export async function autorizado(): Promise<{
  papel: Papel | null;
  campanhaId: string | null;
  mestre: boolean;
}> {
  const papel = await lerPapel();
  const campanha = await campanhaDaMesa();
  return {
    papel,
    campanhaId: campanha?.id ?? null,
    mestre: papel?.tipo === "mestre",
  };
}

export function recusar(estado: number, erro: string): Response {
  return Response.json({ erro }, { status: estado });
}
