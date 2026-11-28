import type { Prova } from "./types";

const URL_BASE = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CHAVE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const configurado = Boolean(URL_BASE && CHAVE);

/**
 * Lê a view pública direto pela API REST do Supabase, usando apenas a chave
 * publicável. Não existe chave secreta neste projeto — quem protege é o RLS.
 */
export async function buscarProvas(metodo?: string): Promise<Prova[]> {
  if (!URL_BASE || !CHAVE) return [];

  const params = new URLSearchParams({
    select: "*",
    order: "data.desc,total.desc",
  });
  if (metodo) params.set("metodo", `eq.${metodo}`);

  const resposta = await fetch(`${URL_BASE}/rest/v1/vw_provas?${params}`, {
    headers: {
      apikey: CHAVE,
      Authorization: `Bearer ${CHAVE}`,
      Accept: "application/json",
    },
    next: { revalidate: 30 },
  });

  if (!resposta.ok) {
    throw new Error(
      `Supabase respondeu ${resposta.status}: ${await resposta.text()}`
    );
  }

  const dados = (await resposta.json()) as Prova[];
  return dados.map((p) => ({ ...p, total: Number(p.total) }));
}

export async function buscarProva(id: string): Promise<Prova | null> {
  if (!URL_BASE || !CHAVE) return null;

  const params = new URLSearchParams({ select: "*", id: `eq.${id}`, limit: "1" });
  const resposta = await fetch(`${URL_BASE}/rest/v1/vw_provas?${params}`, {
    headers: {
      apikey: CHAVE,
      Authorization: `Bearer ${CHAVE}`,
      Accept: "application/json",
    },
    next: { revalidate: 30 },
  });

  if (!resposta.ok) return null;
  const dados = (await resposta.json()) as Prova[];
  if (!dados.length) return null;
  return { ...dados[0], total: Number(dados[0].total) };
}
