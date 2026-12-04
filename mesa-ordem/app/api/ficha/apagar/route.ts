import { buscarUm, alterar, apagar } from "@/lib/servidor/supa";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";
import type { Personagem } from "@/lib/tipos";

/**
 * Apagar a ficha de alguém (teste que ficou na mesa, jogador que saiu).
 *
 * Só o mestre apaga. O banco já tem "on delete cascade" nas perícias, itens,
 * poderes e "on delete set null" no combate, nas rolagens e nos handouts, então
 * apagar a ficha não quebra nada e não apaga o histórico nem o handout.
 */
export async function DELETE(req: Request) {
  const papel = await lerPapel();
  if (papel?.tipo !== "mestre") return Response.json({ erro: "Só o mestre apaga ficha." }, { status: 403 });

  const campanha = await campanhaDaMesa();
  if (!campanha) return Response.json({ erro: "Mesa sem campanha." }, { status: 500 });

  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!id) return Response.json({ erro: "Falta o id da ficha." }, { status: 400 });

  const ficha = await buscarUm<Personagem>(`personagem?select=*&id=eq.${id}&campanha_id=eq.${campanha.id}`);
  if (!ficha) return Response.json({ erro: "Essa ficha não é desta mesa." }, { status: 404 });

  await apagar("personagem", `id=eq.${id}`);

  // quem estava no combate sai da ordem (senão fica um "jogador" fantasma)
  await alterar("combate_participante", `personagem_id=eq.${id}`, { personagem_id: null });

  return Response.json({ ok: true, nome: ficha.nome });
}
