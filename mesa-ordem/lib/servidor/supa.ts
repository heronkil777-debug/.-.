/* Acesso ao Supabase pelo servidor. As chaves nunca chegam ao navegador:
   o navegador só conhece o cookie de sessão. */

const URL_BASE = (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
export const BALDE = "mesa";

const CHAVE =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  process.env.SUPABASE_SECRET_KEY ??
  "";

export const configurado = Boolean(URL_BASE && CHAVE);

function cabecalhos(extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: CHAVE,
    Authorization: `Bearer ${CHAVE}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

async function ler<T>(res: Response): Promise<T> {
  const texto = await res.text();
  if (!res.ok) {
    throw new Error(`supabase ${res.status}: ${texto.slice(0, 400)}`);
  }
  return (texto ? JSON.parse(texto) : null) as T;
}

export async function buscar<T>(caminho: string): Promise<T> {
  const res = await fetch(`${URL_BASE}/rest/v1/${caminho}`, {
    headers: cabecalhos(),
    cache: "no-store",
  });
  return ler<T>(res);
}

/** Uma linha só; devolve null quando não existe. */
export async function buscarUm<T>(caminho: string): Promise<T | null> {
  const linhas = await buscar<T[]>(caminho);
  return Array.isArray(linhas) && linhas.length ? linhas[0] : null;
}

export async function inserir<T>(tabela: string, dados: unknown): Promise<T> {
  const res = await fetch(`${URL_BASE}/rest/v1/${tabela}`, {
    method: "POST",
    headers: cabecalhos({ Prefer: "return=representation" }),
    body: JSON.stringify(dados),
  });
  return ler<T>(res);
}

export async function alterar<T>(
  tabela: string,
  filtro: string,
  dados: unknown,
): Promise<T[]> {
  const res = await fetch(`${URL_BASE}/rest/v1/${tabela}?${filtro}`, {
    method: "PATCH",
    headers: cabecalhos({ Prefer: "return=representation" }),
    body: JSON.stringify(dados),
  });
  return ler<T[]>(res);
}

export async function apagar(tabela: string, filtro: string): Promise<void> {
  const res = await fetch(`${URL_BASE}/rest/v1/${tabela}?${filtro}`, {
    method: "DELETE",
    headers: cabecalhos(),
  });
  if (!res.ok) throw new Error(`supabase ${res.status}: ${await res.text()}`);
}

/** Chama uma função SQL (rpc). */
export async function rpc<T>(nome: string, args: unknown): Promise<T> {
  const res = await fetch(`${URL_BASE}/rest/v1/rpc/${nome}`, {
    method: "POST",
    headers: cabecalhos(),
    body: JSON.stringify(args),
  });
  return ler<T>(res);
}

/* ---------- arquivos (retratos, handouts, mapas) ---------- */

export async function subirArquivo(
  caminho: string,
  bytes: ArrayBuffer,
  tipo: string,
): Promise<void> {
  const res = await fetch(`${URL_BASE}/storage/v1/object/${BALDE}/${caminho}`, {
    method: "POST",
    headers: {
      apikey: CHAVE,
      Authorization: `Bearer ${CHAVE}`,
      "Content-Type": tipo,
      "x-upsert": "true",
    },
    body: bytes,
  });
  if (!res.ok) throw new Error(`storage ${res.status}: ${await res.text()}`);
}

/** Link temporário para o navegador ver a imagem sem expor o balde. */
export async function linkArquivo(caminho: string, segundos = 60 * 60 * 8): Promise<string | null> {
  const res = await fetch(`${URL_BASE}/storage/v1/object/sign/${BALDE}/${caminho}`, {
    method: "POST",
    headers: cabecalhos(),
    body: JSON.stringify({ expiresIn: segundos }),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { signedURL?: string };
  if (!json.signedURL) return null;
  // o Supabase devolve "/storage/v1/object/sign/..." (com o prefixo); alguns
  // ambientes devolvem sem. Aqui só completa o domínio, sem duplicar nada.
  const relativo = json.signedURL.startsWith("/") ? json.signedURL : `/${json.signedURL}`;
  return `${URL_BASE}${relativo}`;
}

export async function apagarArquivo(caminho: string): Promise<void> {
  await fetch(`${URL_BASE}/storage/v1/object/${BALDE}/${caminho}`, {
    method: "DELETE",
    headers: cabecalhos(),
  });
}
