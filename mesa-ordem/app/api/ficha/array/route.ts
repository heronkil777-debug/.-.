import { apagar, buscar, inserir } from "@/lib/servidor/supa";
import { lerPapel } from "@/lib/acesso";

/** Salva de uma vez a lista de perícias, itens ou poderes de uma ficha. */
const TABELAS = new Set(["pericia", "item", "poder"]);

type Linha = Record<string, unknown>;

export async function PUT(req: Request) {
  const papel = await lerPapel();
  if (!papel) return Response.json({ erro: "Entre com o seu código." }, { status: 401 });

  const corpo = (await req.json()) as {
    tabela?: string;
    personagem?: string;
    linhas?: Linha[];
  };

  const tabela = String(corpo.tabela ?? "");
  const personagem = String(corpo.personagem ?? "");
  if (!TABELAS.has(tabela)) return Response.json({ erro: "Tabela inválida." }, { status: 400 });
  if (!personagem) return Response.json({ erro: "Falta o personagem." }, { status: 400 });
  if (papel.tipo === "jogador" && papel.personagem !== personagem) {
    return Response.json({ erro: "Sem permissão." }, { status: 403 });
  }

  await apagar(tabela, `personagem_id=eq.${personagem}`);

  const linhas = (corpo.linhas ?? []).filter((l) => String(l.nome ?? "").trim().length > 0);
  if (!linhas.length) return Response.json({ ok: true, linhas: [] });

  const prontas = linhas.map((l, i) => {
    // a tabela "pericia" é chaveada por (personagem_id, nome): não tem id nem ordem
    const base: Linha = tabela === "pericia" ? { personagem_id: personagem } : { personagem_id: personagem, ordem: i };
    if (tabela === "pericia") {
      base.nome = String(l.nome ?? "").trim();
      base.grau = Math.max(0, Math.min(3, Number(l.grau ?? 0)));
    } else if (tabela === "item") {
      base.tipo = String(l.tipo ?? "item");
      base.nome = String(l.nome ?? "").trim();
      base.detalhe = String(l.detalhe ?? "");
      base.qtd = Math.max(0, Number(l.qtd ?? 1));
    } else {
      base.tipo = String(l.tipo ?? "poder");
      base.nome = String(l.nome ?? "").trim();
      base.circulo = l.circulo === null || l.circulo === undefined ? null : Number(l.circulo);
      base.custo = String(l.custo ?? "");
      base.descricao = String(l.descricao ?? "");
    }
    return base;
  });

  const salvas = await inserir<Linha[]>(tabela, prontas);
  return Response.json({ ok: true, linhas: salvas ?? [] });
}

export async function GET(req: Request) {
  const papel = await lerPapel();
  if (!papel) return Response.json({ erro: "Entre com o seu código." }, { status: 401 });
  const url = new URL(req.url);
  const tabela = url.searchParams.get("tabela") ?? "";
  const personagem = url.searchParams.get("personagem") ?? "";
  if (!TABELAS.has(tabela) || !personagem) {
    return Response.json({ erro: "Pedido inválido." }, { status: 400 });
  }
  // pericia não tem coluna de ordem; fica na ordem do nome
  const ordenacao = tabela === "pericia" ? "order=nome.asc" : "order=ordem.asc";
  const linhas = await buscar(`${tabela}?personagem_id=eq.${personagem}&${ordenacao}`);
  return Response.json({ linhas });
}
