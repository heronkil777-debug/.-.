// Acesso ao Supabase pelo servidor.
//
// A chave de serviço só existe aqui (variável de ambiente da Vercel), nunca
// no navegador. Toda leitura/escrita do cofre passa por este arquivo.

import "server-only";

const URL_BASE = process.env.SUPABASE_URL ?? "";
const CHAVE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export function configurada(): boolean {
  return Boolean(URL_BASE && CHAVE);
}

function cabecalhos(extra: Record<string, string> = {}) {
  return {
    apikey: CHAVE,
    authorization: `Bearer ${CHAVE}`,
    "content-type": "application/json",
    ...extra,
  };
}

export async function sql<T = unknown>(
  tabela: string,
  opcoes: {
    metodo?: "GET" | "POST" | "PATCH" | "DELETE";
    filtros?: string;
    corpo?: unknown;
    colunas?: string;
    single?: boolean;
    prefer?: string;
  } = {},
): Promise<T[]> {
  const {
    metodo = "GET",
    filtros = "",
    corpo,
    colunas = "*",
    prefer = "return=representation",
  } = opcoes;
  const url = `${URL_BASE}/rest/v1/${tabela}?select=${encodeURIComponent(colunas)}${
    filtros ? `&${filtros}` : ""
  }`;
  const r = await fetch(url, {
    method: metodo,
    headers: cabecalhos({ Prefer: prefer }),
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    cache: "no-store",
  });
  if (!r.ok) {
    const texto = await r.text();
    throw new Error(`supabase ${metodo} ${tabela}: ${r.status} ${texto.slice(0, 300)}`);
  }
  if (r.status === 204) return [];
  const t = await r.text();
  return (t ? JSON.parse(t) : []) as T[];
}

/** Insere ou atualiza pela chave primária. */
export async function upsert<T = unknown>(tabela: string, linha: unknown): Promise<T[]> {
  const r = await fetch(`${URL_BASE}/rest/v1/${tabela}`, {
    method: "POST",
    headers: cabecalhos({ Prefer: "resolution=merge-duplicates,return=representation" }),
    body: JSON.stringify(linha),
    cache: "no-store",
  });
  if (!r.ok) {
    const texto = await r.text();
    throw new Error(`supabase upsert ${tabela}: ${r.status} ${texto.slice(0, 300)}`);
  }
  return (await r.json()) as T[];
}

// ---------------- Storage ----------------

export async function subirArquivo(
  caminho: string,
  dados: ArrayBuffer,
  tipo: string,
): Promise<void> {
  const r = await fetch(`${URL_BASE}/storage/v1/object/audios/${caminho}`, {
    method: "POST",
    headers: {
      apikey: CHAVE,
      authorization: `Bearer ${CHAVE}`,
      "content-type": tipo,
      "x-upsert": "true",
    },
    body: dados,
  });
  if (!r.ok) {
    throw new Error(`storage ${caminho}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  }
}

/** Link assinado de 7 dias — o balde é privado, ninguém abre sem isto. */
export async function linkAssinado(caminho: string, segundos = 604800): Promise<string> {
  const r = await fetch(`${URL_BASE}/storage/v1/object/sign/audios/${caminho}`, {
    method: "POST",
    headers: cabecalhos(),
    body: JSON.stringify({ expiresIn: segundos }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`storage sign ${caminho}: ${r.status}`);
  const dados = (await r.json()) as { signedURL: string };
  return `${URL_BASE}/storage/v1${dados.signedURL}`;
}

export async function apagarArquivo(caminho: string): Promise<void> {
  const r = await fetch(`${URL_BASE}/storage/v1/object/audios/${caminho}`, {
    method: "DELETE",
    headers: { apikey: CHAVE, authorization: `Bearer ${CHAVE}` },
  });
  if (!r.ok && r.status !== 404) throw new Error(`storage delete ${caminho}: ${r.status}`);
}

export async function baixarArquivo(caminho: string): Promise<ArrayBuffer | null> {
  const r = await fetch(`${URL_BASE}/storage/v1/object/audios/${caminho}`, {
    headers: { apikey: CHAVE, authorization: `Bearer ${CHAVE}` },
    cache: "no-store",
  });
  if (!r.ok) return null;
  return await r.arrayBuffer();
}
