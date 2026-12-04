import { buscar, configurado } from "@/lib/servidor/supa";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";
import { buscarUm } from "@/lib/servidor/supa";
import type { Acervo, Combate, Participante } from "@/lib/tipos";

/** Tudo que a mesa precisa, em uma chamada só. */
export async function GET() {
  if (!configurado) return Response.json({ erro: "Banco não configurado." }, { status: 503 });

  const papel = await lerPapel();
  if (!papel) return Response.json({ erro: "Entre com o seu código." }, { status: 401 });
  const mestre = papel.tipo === "mestre";

  const simples = await campanhaDaMesa();
  if (!simples) return Response.json({ erro: "Mesa sem campanha." }, { status: 500 });
  // só o mestre recebe o código da mesa
  const campanha = mestre
    ? (await buscarUm<{ id: string; nome: string; codigo_mestre: string }>(
        "campanha?select=id,nome,codigo_mestre&limit=1",
      )) ?? { ...simples, codigo_mestre: "" }
    : { ...simples, codigo_mestre: "" };

  const cid = campanha.id;
  const idPersonagem = papel.tipo === "jogador" ? papel.personagem : null;
  if (papel.tipo === "convidado") {
    return Response.json(
      { erro: "Você ainda não tem ficha. Crie a sua primeiro.", precisaFicha: true },
      { status: 409 },
    );
  }

  const [personagensTodas, periciasTodas, itensTodos, poderesTodos, npcs, ameacas, handoutsTodos, mapas, combates, rolagens] =
    await Promise.all([
      buscar<Acervo["personagens"]>(`personagem?campanha_id=eq.${cid}&order=criado_em.asc`),
      buscar<Acervo["pericias"]>("pericia?select=*&order=nome.asc"),
      buscar<Acervo["itens"]>("item?select=*&order=ordem.asc"),
      buscar<Acervo["poderes"]>("poder?select=*&order=ordem.asc"),
      mestre ? buscar<Acervo["npcs"]>(`npc?campanha_id=eq.${cid}&order=criado_em.asc`) : Promise.resolve([]),
      mestre ? buscar<Acervo["ameacas"]>(`ameaca?campanha_id=eq.${cid}&order=nome.asc`) : Promise.resolve([]),
      // o jogador não pode nem receber o handout secreto de outro: filtra no banco
      buscar<Acervo["handouts"]>(
        mestre
          ? `handout?campanha_id=eq.${cid}&order=criado_em.asc`
          : `handout?campanha_id=eq.${cid}&or=(para_personagem.is.null,para_personagem.eq.${idPersonagem})&order=criado_em.asc`,
      ),
      mestre ? buscar<Acervo["mapas"]>(`mapa?campanha_id=eq.${cid}&order=criado_em.asc`) : Promise.resolve([]),
      buscar<Combate[]>(`combate?campanha_id=eq.${cid}&ativo=eq.true&order=criado_em.desc&limit=1`),
      buscar<Acervo["rolagens"]>(`rolagem?campanha_id=eq.${cid}&order=criado_em.desc&limit=30`),
    ]);

  // o mestre vê as fichas de todos; o jogador vê a dele — e a de quem já apareceu no combate
  const visiveis = mestre
    ? personagensTodas
    : personagensTodas.filter((p) => p.id === idPersonagem);

  const meus = new Set(visiveis.map((p) => p.id));
  const combate = combates?.[0] ?? null;
  const participantes = combate
    ? await buscar<Participante[]>(
        `combate_participante?combate_id=eq.${combate.id}&order=iniciativa.desc`,
      )
    : [];

  const acervo: Acervo = {
    campanha,
    personagens: visiveis,
    pericias: periciasTodas.filter((p) => meus.has(p.personagem_id)),
    itens: itensTodos.filter((i) => meus.has(i.personagem_id)),
    poderes: poderesTodos.filter((p) => meus.has(p.personagem_id)),
    npcs,
    ameacas,
    handouts: mestre
      ? handoutsTodos
      : handoutsTodos.filter((h) => !h.para_personagem || h.para_personagem === idPersonagem),
    mapas,
    combate,
    participantes,
    rolagens,
  };

  return Response.json({ acervo, mestre, eu: idPersonagem });
}
