import { apagar, alterar, inserir } from "@/lib/servidor/supa";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";

/* O que o mestre guarda: NPCs, ameaças, handouts e mapas. */

const TABELAS = new Set(["npc", "ameaca", "handout", "mapa"]);

const CAMPOS: Record<string, string[]> = {
  npc: ["nome", "nota", "retrato"],
  ameaca: ["nome", "vd", "pv", "defesa", "nota", "retrato"],
  handout: ["nome", "nota", "imagem", "para_personagem"],
  mapa: ["nome", "imagem", "colunas", "linhas", "metros", "nota"],
};

type Corpo = { tabela?: string; acao?: string; id?: string; dados?: unknown } & Record<string, unknown>;

export async function POST(req: Request) {
  const papel = await lerPapel();
  if (papel?.tipo !== "mestre") return Response.json({ erro: "Só o mestre." }, { status: 403 });
  const campanha = await campanhaDaMesa();
  if (!campanha) return Response.json({ erro: "Mesa sem campanha." }, { status: 500 });

  const corpo = (await req.json()) as Corpo;
  const tabela = String(corpo.tabela ?? "");
  if (!TABELAS.has(tabela)) return Response.json({ erro: "Tabela inválida." }, { status: 400 });

  const dados = (corpo.dados ?? {}) as Record<string, unknown>;
  const limpo: Record<string, unknown> = {};
  for (const c of CAMPOS[tabela]) if (dados[c] !== undefined) limpo[c] = dados[c];
  if (tabela === "ameaca") {
    if (limpo.pv !== undefined) limpo.pv = Math.max(1, Number(limpo.pv));
    if (limpo.defesa !== undefined) limpo.defesa = Number(limpo.defesa);
  }
  if (limpo.para_personagem === "" || limpo.para_personagem === "todos") limpo.para_personagem = null;

  const linha = await inserir<Record<string, unknown>[]>(tabela, { ...limpo, campanha_id: campanha.id });
  return Response.json({ ok: true, linha: linha?.[0] ?? null });
}

export async function PATCH(req: Request) {
  const papel = await lerPapel();
  if (papel?.tipo !== "mestre") return Response.json({ erro: "Só o mestre." }, { status: 403 });

  const corpo = (await req.json()) as Corpo;
  const tabela = String(corpo.tabela ?? "");
  const id = String(corpo.id ?? "");
  if (!TABELAS.has(tabela) || !id) return Response.json({ erro: "Pedido inválido." }, { status: 400 });

  const dados = (corpo.dados ?? {}) as Record<string, unknown>;
  const limpo: Record<string, unknown> = {};
  for (const c of CAMPOS[tabela]) if (dados[c] !== undefined) limpo[c] = dados[c];
  if (limpo.para_personagem === "" || limpo.para_personagem === "todos") limpo.para_personagem = null;

  const linhas = await alterar<Record<string, unknown>[]>(tabela, `id=eq.${id}`, limpo);
  return Response.json({ ok: true, linha: linhas?.[0] ?? null });
}

export async function DELETE(req: Request) {
  const papel = await lerPapel();
  if (papel?.tipo !== "mestre") return Response.json({ erro: "Só o mestre." }, { status: 403 });
  const url = new URL(req.url);
  const tabela = url.searchParams.get("tabela") ?? "";
  const id = url.searchParams.get("id") ?? "";
  if (!TABELAS.has(tabela) || !id) return Response.json({ erro: "Pedido inválido." }, { status: 400 });
  await apagar(tabela, `id=eq.${id}`);
  return Response.json({ ok: true });
}
