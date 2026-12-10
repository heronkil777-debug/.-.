/* Escolha do visual do site (A = papel/tinta, B = colagem).

   Fica num cookie por visitante, sem mexer no banco: o visitante NÃO escolhe
   nada, quem escolhe é o Mateus pelo botão do topo. A troca ao vivo é feita
   pelo JS; este módulo é a memória (para a página já nascer no visual certo,
   inclusive quando o JS ainda não chegou).

   Visualização: o painel usa sessão própria (`artista`) ou o parâmetro
   ?chave=SENHA na URL — nesse último caso a sessão dura 7 dias. */

import { cookies } from "next/headers";
import { timingSafeEqual } from "node:crypto";
import { estaLogado } from "../sessao";

export const COOKIE_VISUAL = "visual";
export const VISUAIS = ["a", "b"] as const;
export type Visual = (typeof VISUAIS)[number];

export function ehVisual(v: unknown): v is Visual {
  return typeof v === "string" && (VISUAIS as readonly string[]).includes(v);
}

/** true quando quem está pedindo pode trocar o visual. */
export async function podeVerVisual(chave?: string | null): Promise<boolean> {
  if (await estaLogado()) return true;
  const senha = process.env.ADMIN_SENHA ?? "";
  if (!senha || !chave) return false;
  const a = Buffer.from(String(chave));
  const b = Buffer.from(senha);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Visual guardado neste navegador.

    Sem cookie = B (a colagem), que é a versão em avaliação. Quem quiser ver a
    anterior usa o atalho /visual/a, e aí o cookie guarda a escolha. */
export const VISUAL_PADRAO: Visual = "b";

export async function visualDaSessao(): Promise<Visual> {
  const jarro = await cookies();
  const v = jarro.get(COOKIE_VISUAL)?.value;
  return ehVisual(v) ? v : VISUAL_PADRAO;
}
