import { buscar, buscarUm } from "./servidor/supa";
import { derivados } from "./regras";
import type {
  Acervo,
  Ameaca,
  Combate,
  Handout,
  Item,
  Mapa,
  Npc,
  Participante,
  Pericia,
  Personagem,
  Poder,
  Rolagem,
} from "./tipos";

/** Resumo curto de cada agente: só o que aparece no painel do grupo. */
function resumoDoGrupo(personagens: Personagem[]): NonNullable<Acervo["equipe"]> {
  return personagens.map((p) => {
    const d = derivados(p);
    return {
      id: p.id,
      nome: p.nome,
      jogador: p.jogador,
      classe: p.classe,
      nex: p.nex,
      pv: p.pv_atual ?? d.pvMax,
      pvMax: d.pvMax,
      pe: p.pe_atual ?? d.peMax,
      peMax: d.peMax,
      san: p.san_atual ?? d.sanMax,
      sanMax: d.sanMax,
    };
  });
}

/** Carrega tudo para o mestre, direto do banco (sem passar pela API). */
export async function acervoDoMestre(campanhaId: string): Promise<Acervo> {
  const [campanha, personagens, pericias, itens, poderes, npcs, ameacas, handouts, mapas, combates, rolagens, noAr] =
    await Promise.all([
      buscarUm<{ id: string; nome: string }>("campanha?select=id,nome&limit=1"),
      buscar<Personagem[]>(`personagem?campanha_id=eq.${campanhaId}&order=criado_em.asc`),
      buscar<Pericia[]>("pericia?select=*"),
      buscar<Item[]>("item?select=*&order=ordem.asc"),
      buscar<Poder[]>("poder?select=*&order=ordem.asc"),
      buscar<Npc[]>(`npc?campanha_id=eq.${campanhaId}&order=criado_em.asc`),
      buscar<Ameaca[]>(`ameaca?campanha_id=eq.${campanhaId}&order=nome.asc`),
      buscar<Handout[]>(`handout?campanha_id=eq.${campanhaId}&order=criado_em.asc`),
      buscar<Mapa[]>(`mapa?campanha_id=eq.${campanhaId}&order=criado_em.asc`),
      buscar<Combate[]>(`combate?campanha_id=eq.${campanhaId}&ativo=eq.true&order=criado_em.desc&limit=1`),
      buscar<Rolagem[]>(`rolagem?campanha_id=eq.${campanhaId}&order=criado_em.desc&limit=40`),
      buscarUm<{ mapa_atual: string | null }>(`campanha?select=mapa_atual&id=eq.${campanhaId}`),
    ]);

  const combate = combates?.[0] ?? null;
  const participantes = combate
    ? await buscar<Participante[]>(
        `combate_participante?combate_id=eq.${combate.id}&order=iniciativa.desc`,
      )
    : [];

  const visiveis = new Set(personagens.map((p) => p.id));

  return {
    campanha: { ...(campanha ?? { id: campanhaId, nome: "Mesa" }), codigo_mestre: "" },
    equipe: resumoDoGrupo(personagens),
    personagens,
    pericias: pericias.filter((p) => visiveis.has(p.personagem_id)),
    itens: itens.filter((i) => visiveis.has(i.personagem_id)),
    poderes: poderes.filter((p) => visiveis.has(p.personagem_id)),
    npcs,
    ameacas,
    handouts,
    mapas,
    mapaAtual: noAr?.mapa_atual ?? null,
    combate,
    participantes,
    rolagens,
  };
}

/** Carrega a ficha de um jogador (só a dele, mais o que é público da mesa). */
export async function acervoDoJogador(campanhaId: string, personagemId: string): Promise<Acervo> {
  const [campanha, personagem, pericias, itens, poderes, handouts, mapasDoJogador, noAr, combates, rolagens, todosDaMesa] =
    await Promise.all([
      buscarUm<{ id: string; nome: string }>("campanha?select=id,nome&limit=1"),
      buscarUm<Personagem>(`personagem?select=*&id=eq.${personagemId}`),
      buscar<Pericia[]>(`pericia?personagem_id=eq.${personagemId}`),
      buscar<Item[]>(`item?personagem_id=eq.${personagemId}&order=ordem.asc`),
      buscar<Poder[]>(`poder?personagem_id=eq.${personagemId}&order=ordem.asc`),
      // a biblioteca de ameaças é do mestre: nem sai do banco quando quem pede é jogador
      buscar<Handout[]>(`handout?campanha_id=eq.${campanhaId}&order=criado_em.asc`),
      buscar<Mapa[]>(`mapa?campanha_id=eq.${campanhaId}&order=criado_em.asc`),
      buscarUm<{ mapa_atual: string | null }>(`campanha?select=mapa_atual&id=eq.${campanhaId}`),
      buscar<Combate[]>(`combate?campanha_id=eq.${campanhaId}&ativo=eq.true&limit=1`),
      buscar<Rolagem[]>(`rolagem?campanha_id=eq.${campanhaId}&order=criado_em.desc&limit=40`),
      // só para o resumo de vida/sanidade: a ficha alheia não vai junto
      buscar<Personagem[]>(`personagem?campanha_id=eq.${campanhaId}&order=criado_em.asc`),
    ]);

  const combate = combates?.[0] ?? null;
  const participantes = combate
    ? await buscar<Participante[]>(`combate_participante?combate_id=eq.${combate.id}&order=iniciativa.desc`)
    : [];

  return {
    campanha: { ...(campanha ?? { id: campanhaId, nome: "Mesa" }), codigo_mestre: "" },
    // o resumo de todos os agentes: barra de vida do colega é informação de mesa
    equipe: resumoDoGrupo(todosDaMesa),
    personagens: personagem ? [personagem] : [],
    pericias,
    itens,
    poderes,
    npcs: [],
    ameacas: [],
    handouts: handouts.filter((h) => !h.para_personagem || h.para_personagem === personagemId),
    // o mapa é para o grupo olhar: vem só o que o mestre soltou
    mapas: mapasDoJogador.filter((m) => m.id === (noAr?.mapa_atual ?? "")),
    mapaAtual: noAr?.mapa_atual ?? null,
    combate,
    participantes,
    rolagens,
  };
}
