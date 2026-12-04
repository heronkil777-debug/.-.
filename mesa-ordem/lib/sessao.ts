import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { lerPapel, campanhaDaMesa } from "./acesso";

/** Portaria do lado servidor: manda para a entrada quem não tem código. */
export async function exigirMestre() {
  const papel = await lerPapel();
  if (!papel) redirect("/entrar");
  if (papel.tipo === "convidado") redirect("/f/criar");
  if (papel.tipo !== "mestre") redirect("/f");
  const campanha = await campanhaDaMesa();
  if (!campanha) redirect("/entrar");
  return campanha;
}

export async function exigirJogador() {
  const papel = await lerPapel();
  if (!papel) redirect("/entrar");
  if (papel.tipo === "mestre") redirect("/m");
  if (papel.tipo === "convidado") redirect("/f/criar");
  const campanha = await campanhaDaMesa();
  if (!campanha) redirect("/entrar");
  return { campanha, personagemId: papel.personagem };
}
