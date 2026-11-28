import { PROVAS_DEMO } from "./demo";
import { slug } from "./agregados";
import type { Prova } from "./types";

const URL_BASE = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CHAVE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const configurado = Boolean(URL_BASE && CHAVE);

/**
 * Fora de produção, se o banco não responder, cai no espelho local do seed para
 * o design continuar inspecionável offline. A página mostra de onde veio o dado.
 */
const PERMITE_DEMO = process.env.NODE_ENV !== "production";

export type Origem = "banco" | "demo" | "erro";

export type Resultado = {
  provas: Prova[];
  origem: Origem;
  erro: string | null;
};

function demo(metodo?: string): Prova[] {
  return metodo ? PROVAS_DEMO.filter((p) => p.metodo === metodo) : PROVAS_DEMO;
}

async function pedir(caminho: string): Promise<Response> {
  return fetch(`${URL_BASE}/rest/v1/${caminho}`, {
    headers: {
      apikey: CHAVE!,
      Authorization: `Bearer ${CHAVE}`,
      Accept: "application/json",
    },
    next: { revalidate: 30 },
  });
}

/**
 * Lê a view pública pela API REST do Supabase usando só a chave publicável.
 * Nenhuma chave secreta existe neste projeto — quem protege é o RLS.
 */
export async function buscarProvas(metodo?: string): Promise<Resultado> {
  if (!configurado) {
    return PERMITE_DEMO
      ? { provas: demo(metodo), origem: "demo", erro: "Supabase não configurado" }
      : { provas: [], origem: "erro", erro: "Supabase não configurado" };
  }

  const params = new URLSearchParams({
    select: "*",
    order: "data.desc,total.desc",
  });
  if (metodo) params.set("metodo", `eq.${metodo}`);

  try {
    const resposta = await pedir(`vw_provas?${params}`);
    if (!resposta.ok) {
      throw new Error(`${resposta.status} ${await resposta.text()}`);
    }
    const dados = (await resposta.json()) as Prova[];
    return {
      provas: dados.map((p) => ({ ...p, total: Number(p.total) })),
      origem: "banco",
      erro: null,
    };
  } catch (e) {
    const erro = e instanceof Error ? e.message : String(e);
    return PERMITE_DEMO
      ? { provas: demo(metodo), origem: "demo", erro }
      : { provas: [], origem: "erro", erro };
  }
}

/**
 * O arquivo inteiro, para as páginas de análise (ranking, produtores, diário,
 * plano, comparação). Nenhuma delas pede "tudo menos a atual" ao banco: uma
 * consulta só serve todas, porque o caderno é pequeno por natureza.
 */
export async function buscarArquivo(): Promise<Resultado> {
  return buscarProvas();
}

export async function buscarProdutor(slugAlvo: string): Promise<{
  provas: Prova[];
  origem: Origem;
}> {
  const { provas, origem } = await buscarProvas();
  return {
    provas: provas.filter((p) => slug(p.produtor) === slugAlvo),
    origem,
  };
}

export async function buscarProva(id: string): Promise<Prova | null> {
  if (!configurado) {
    return PERMITE_DEMO ? (PROVAS_DEMO.find((p) => p.id === id) ?? null) : null;
  }

  const params = new URLSearchParams({ select: "*", id: `eq.${id}`, limit: "1" });

  try {
    const resposta = await pedir(`vw_provas?${params}`);
    if (!resposta.ok) throw new Error(String(resposta.status));
    const dados = (await resposta.json()) as Prova[];
    if (!dados.length) {
      return PERMITE_DEMO
        ? (PROVAS_DEMO.find((p) => p.id === id) ?? null)
        : null;
    }
    return { ...dados[0], total: Number(dados[0].total) };
  } catch {
    return PERMITE_DEMO ? (PROVAS_DEMO.find((p) => p.id === id) ?? null) : null;
  }
}
