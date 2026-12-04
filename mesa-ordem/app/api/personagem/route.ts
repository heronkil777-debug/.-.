import { buscarUm, inserir, alterar, apagar } from "@/lib/servidor/supa";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";
import { derivados, type Classe } from "@/lib/regras";
import type { Personagem } from "@/lib/tipos";

const CLASSES = new Set(["combatente", "especialista", "ocultista"]);

function codigoNovo(): string {
  const alfabeto = "abcdefghjkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += alfabeto[Math.floor(Math.random() * alfabeto.length)];
  return s;
}

const CAMPOS = new Set([
  "nome",
  "jogador",
  "classe",
  "nex",
  "agilidade",
  "forca",
  "intelecto",
  "presenca",
  "vigor",
  "pv_atual",
  "pe_atual",
  "san_atual",
  "pv_bonus",
  "pe_bonus",
  "san_bonus",
  "defesa_bonus",
  "bloqueio_natural",
  "bloqueio_bonus",
  "origem",
  "trilha",
  "trilha_pv",
  "trilha_pe",
  "trilha_san",
  "nota",
  "retrato",
  "marcos",
]);

const NUMERO = new Set([
  "nex",
  "agilidade",
  "forca",
  "intelecto",
  "presenca",
  "vigor",
  "pv_bonus",
  "pe_bonus",
  "san_bonus",
  "defesa_bonus",
  "bloqueio_natural",
  "bloqueio_bonus",
  "trilha_pv",
  "trilha_pe",
  "trilha_san",
]);

/** Campos que são texto (o resto dos CAMPOS é número ou JSON). */
const TEXTO = new Set(["nome", "jogador", "origem", "trilha", "nota", "retrato"]);

function limpar(entrada: Record<string, unknown>): Record<string, unknown> {
  const saida: Record<string, unknown> = {};
  for (const [chave, valor] of Object.entries(entrada)) {
    if (!CAMPOS.has(chave)) continue;
    if (!TEXTO.has(chave) && !NUMERO.has(chave)) {
      saida[chave] = valor; // classe, marcos
      continue;
    }
    if (TEXTO.has(chave)) {
      saida[chave] = String(valor ?? "");
      continue;
    }
    if (NUMERO.has(chave)) {
      const n = typeof valor === "number" ? valor : parseInt(String(valor ?? ""), 10);
      if (!Number.isFinite(n)) continue;
      saida[chave] = chave === "nex" ? Math.max(5, Math.min(99, Math.round(n / 5) * 5)) : n;
    } else {
      saida[chave] = valor;
    }
  }
  if (typeof saida.classe === "string" && !CLASSES.has(saida.classe)) delete saida.classe;
  return saida;
}

/** O jogador só pode editar a própria ficha; o mestre edita qualquer uma. */
async function podeEditar(id: string): Promise<boolean> {
  const papel = await lerPapel();
  if (!papel) return false;
  if (papel.tipo === "mestre") return true;
  if (papel.tipo === "jogador") return papel.personagem === id;
  return false;
}

export async function GET(req: Request) {
  const papel = await lerPapel();
  if (!papel) return Response.json({ erro: "Entre com o seu código." }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id") ?? (papel.tipo === "jogador" ? papel.personagem : "");
  if (!id) return Response.json({ erro: "Falta o id." }, { status: 400 });
  // a ficha é do jogador e do mestre; outro jogador não lê
  if (!(await podeEditar(id))) return Response.json({ erro: "Sem permissão." }, { status: 403 });
  const ficha = await buscarUm<Personagem>(`personagem?select=*&id=eq.${id}`);
  return Response.json({ personagem: ficha });
}

export async function POST(req: Request) {
  const papel = await lerPapel();
  if (!papel) return Response.json({ erro: "Entre com um código." }, { status: 401 });
  // o mestre cria para qualquer um; quem entrou pelo convite cria a própria ficha
  if (papel.tipo === "jogador") {
    return Response.json({ erro: "Você já tem ficha nesta mesa." }, { status: 409 });
  }
  const campanha = await campanhaDaMesa();
  if (!campanha) return Response.json({ erro: "Mesa sem campanha." }, { status: 500 });

  const corpo = (await req.json()) as Record<string, unknown>;
  const dados = limpar(corpo);
  const classe = (dados.classe as Classe) ?? "combatente";
  const base = {
    agilidade: 1,
    forca: 1,
    intelecto: 1,
    presenca: 1,
    vigor: 1,
    nex: 5,
    ...dados,
    classe,
  } as unknown as Personagem;
  const d = derivados(base);

  const criado = await inserir<Personagem[]>("personagem", {
    ...base,
    campanha_id: campanha.id,
    codigo: codigoNovo(),
    pv_atual: d.pvMax,
    pe_atual: d.peMax,
    san_atual: d.sanMax,
    atualizado_em: new Date().toISOString(),
  });

  // quem estava como convidado passa a ser o dono desta ficha
  if (papel.tipo === "convidado" && criado?.[0]) {
    const { gravarPapel } = await import("@/lib/acesso");
    await gravarPapel({ tipo: "jogador", personagem: criado[0].id });
  }

  return Response.json({ personagem: criado?.[0] ?? null });
}

export async function PATCH(req: Request) {
  const corpo = (await req.json()) as { id?: string } & Record<string, unknown>;
  const id = String(corpo.id ?? "");
  if (!id) return Response.json({ erro: "Falta o id." }, { status: 400 });
  if (!(await podeEditar(id))) return Response.json({ erro: "Sem permissão." }, { status: 403 });

  const dados = limpar(corpo);
  delete dados.classe;

  const atual = await buscarUm<Personagem>(`personagem?select=*&id=eq.${id}`);
  if (!atual) return Response.json({ erro: "Ficha não existe." }, { status: 404 });

  // o motor de regras fala trilhaPv; o pedido chega como trilha_pv (nome da coluna).
  // A linha que veio do banco já traz os dois nomes; aqui só completa o que chegou agora.
  const juntar = (base: Record<string, unknown>, novo: Record<string, unknown>) => {
    const fora: Record<string, unknown> = { ...base, ...novo };
    if (novo.trilha_pv !== undefined) fora.trilhaPv = novo.trilha_pv;
    if (novo.trilha_pe !== undefined) fora.trilhaPe = novo.trilha_pe;
    if (novo.trilha_san !== undefined) fora.trilhaSan = novo.trilha_san;
    return fora;
  };

  // mudou NEX, atributo, trilha ou bônus? o máximo cresce, e a vida/esforço/sanidade sobem junto
  const antes = derivados(atual);
  const depois = derivados(
    juntar(atual as unknown as Record<string, unknown>, dados) as unknown as Personagem,
  );

  const repor = (atualAgora: number | null, maxAntes: number, maxDepois: number) => {
    const valor = atualAgora ?? maxAntes;
    const diferenca = maxDepois - maxAntes;
    return Math.max(0, Math.min(maxDepois, valor + (diferenca > 0 ? diferenca : 0)));
  };

  /* os três recursos sempre ficam dentro da faixa 0..máximo, venha o número de
     onde vier (ficha, painel da cena, combate). Sem isso, um 999 ou um −50
     entrava no banco e a barra da ficha ficava quebrada. */
  const dentro = (valor: unknown, max: number) => {
    const n = Number(valor);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(max, Math.trunc(n)));
  };

  const patch: Record<string, unknown> = { ...dados, atualizado_em: new Date().toISOString() };
  patch.pv_atual =
    dados.pv_atual === undefined
      ? repor(atual.pv_atual, antes.pvMax, depois.pvMax)
      : dentro(dados.pv_atual, depois.pvMax);
  patch.pe_atual =
    dados.pe_atual === undefined
      ? repor(atual.pe_atual, antes.peMax, depois.peMax)
      : dentro(dados.pe_atual, depois.peMax);
  patch.san_atual =
    dados.san_atual === undefined
      ? repor(atual.san_atual, antes.sanMax, depois.sanMax)
      : dentro(dados.san_atual, depois.sanMax);

  const linhas = await alterar<Personagem[]>("personagem", `id=eq.${id}`, patch);
  return Response.json({ personagem: linhas?.[0] ?? null });
}

export async function DELETE(req: Request) {
  const papel = await lerPapel();
  if (papel?.tipo !== "mestre") return Response.json({ erro: "Só o mestre apaga." }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return Response.json({ erro: "Falta o id." }, { status: 400 });
  await apagar("personagem", `id=eq.${id}`);
  return Response.json({ ok: true });
}
