import { inserir } from "./servidor/supa";
import { AMEACAS_DO_LIVRO, PERSONAGENS_EXEMPLO } from "./exemplo";
import { derivados } from "./regras";

/**
 * Enche a mesa recém-aberta com o que o mestre precisa ter na mão:
 * as fichas de exemplo, as ameaças base e dois handouts de demonstração.
 * Tudo é editável e apagável — é ponto de partida, não regra.
 */
export async function semear(campanhaId: string): Promise<void> {
  /* 3 fichas de exemplo, cada uma com o seu código de jogador */
  const alfabeto = "abcdefghjkmnpqrstuvwxyz23456789";
  const codigo = () =>
    Array.from({ length: 6 }, () => alfabeto[Math.floor(Math.random() * alfabeto.length)]).join("");

  for (const modelo of PERSONAGENS_EXEMPLO) {
    const d = derivados(modelo as never);
    const criado = await inserir<{ id: string }[]>("personagem", {
      campanha_id: campanhaId,
      codigo: codigo(),
      nome: modelo.nome,
      jogador: modelo.jogador,
      classe: modelo.classe,
      nex: modelo.nex,
      agilidade: modelo.agilidade,
      forca: modelo.forca,
      intelecto: modelo.intelecto,
      presenca: modelo.presenca,
      vigor: modelo.vigor,
      origem: modelo.origem,
      nota: modelo.nota,
      pv_atual: d.pvMax,
      pe_atual: d.peMax,
      san_atual: d.sanMax,
    });
    const id = criado?.[0]?.id;
    if (!id) continue;

    await inserir("pericia", modelo.pericias.map(([nome, grau]) => ({ personagem_id: id, nome, grau })));
    await inserir(
      "item",
      modelo.itens.map((i, ordem) => ({ personagem_id: id, ordem, ...i })),
    );
    await inserir(
      "poder",
      modelo.poderes.map((p, ordem) => ({
        personagem_id: id,
        ordem,
        tipo: p.tipo,
        nome: p.nome,
        custo: p.custo,
        descricao: p.descricao,
        circulo: p.circulo ?? null,
      })),
    );
  }

  await inserir(
    "ameaca",
    AMEACAS_DO_LIVRO.map((a) => ({ campanha_id: campanhaId, ...a })),
  );

  await inserir("npc", [
    {
      campanha_id: campanhaId,
      nome: "Delegado Rui",
      nota: "Sabe mais do que diz. Entrega pistas se for pressionado com cuidado.",
    },
    {
      campanha_id: campanhaId,
      nome: "Dona Nair",
      nota: "Zeladora do prédio. Viu tudo e não conta pra polícia.",
    },
    {
      campanha_id: campanhaId,
      nome: "O Homem do Corredor",
      nota: "Aparece nos lugares antes dos agentes. Nunca fala.",
    },
  ]);
}
