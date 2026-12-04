import { buscarUm, alterar } from "@/lib/servidor/supa";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";

/**
 * Qual mapa está "no ar" para os jogadores.
 *
 * Só o mestre liga e desliga. O jogador não escolhe mapa: ele vê o que o
 * mestre soltou. Sem isso, a aba de mapa do jogador viraria um álbum com os
 * desenhos que ele ainda não deveria ver.
 */
export async function POST(req: Request) {
  const papel = await lerPapel();
  if (papel?.tipo !== "mestre") return Response.json({ erro: "Só o mestre." }, { status: 403 });

  const campanha = await campanhaDaMesa();
  if (!campanha) return Response.json({ erro: "Mesa sem campanha." }, { status: 500 });

  const corpo = (await req.json().catch(() => ({}))) as { mapa_id?: string | null };
  const mapaId = corpo.mapa_id ? String(corpo.mapa_id) : null;

  if (mapaId) {
    // só aceita mapa desta mesa
    const dono = await buscarUm<{ id: string }>(
      `mapa?select=id&id=eq.${mapaId}&campanha_id=eq.${campanha.id}`,
    );
    if (!dono) return Response.json({ erro: "Mapa não é desta mesa." }, { status: 404 });
  }

  await alterar("campanha", `id=eq.${campanha.id}`, { mapa_atual: mapaId });

  return Response.json({ ok: true, mapa_atual: mapaId });
}
