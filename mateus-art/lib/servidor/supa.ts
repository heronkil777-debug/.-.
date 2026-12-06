/* Acesso ao Supabase pelo servidor. As chaves nunca chegam ao navegador. */

const URL_BASE = (process.env.SUPABASE_URL ?? "").replace(/\/+$/, "");
export const BALDE = process.env.SUPABASE_BUCKET ?? "arte";

const CHAVE =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? "";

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

function url(tabela: string, consulta = ""): string {
  return `${URL_BASE}/rest/v1/${tabela}${consulta ? `?${consulta}` : ""}`;
}

export async function buscar<T>(caminho: string): Promise<T[]> {
  if (!configurado) return [];
  const res = await fetch(url(caminho), { headers: cabecalhos(), cache: "no-store" });
  return (await ler<T[]>(res)) ?? [];
}

export async function buscarUm<T>(caminho: string): Promise<T | null> {
  const lista = await buscar<T>(caminho);
  return lista[0] ?? null;
}

/** Insere uma linha (ou várias) e devolve o que o banco gravou. */
export async function inserir<T>(tabela: string, dados: unknown): Promise<T | null> {
  if (!configurado) throw new Error("banco não configurado");
  const res = await fetch(url(tabela), {
    method: "POST",
    headers: cabecalhos({ Prefer: "return=representation" }),
    body: JSON.stringify(dados),
  });
  return ler<T>(res);
}

export async function alterar<T>(tabela: string, filtro: string, dados: unknown): Promise<T | null> {
  if (!configurado) throw new Error("banco não configurado");
  const res = await fetch(url(tabela, filtro), {
    method: "PATCH",
    headers: cabecalhos({ Prefer: "return=representation" }),
    body: JSON.stringify(dados),
  });
  return ler<T>(res);
}

export async function apagar(tabela: string, filtro: string): Promise<void> {
  if (!configurado) throw new Error("banco não configurado");
  const res = await fetch(url(tabela, filtro), { method: "DELETE", headers: cabecalhos() });
  await ler<unknown>(res);
}

/**
 * "sobrescrever" para o painel: apaga as linhas do filtro e insere a lista
 * nova em uma tacada. Usado nas listas (serviços, pacotes, galeria) para o
 * painel poder reordenar tudo sem ficar caçando id por id.
 */
export async function substituir<T>(tabela: string, filtro: string, linhas: unknown[]): Promise<T | null> {
  await apagar(tabela, filtro);
  if (!linhas.length) return null;
  return inserir<T>(tabela, linhas);
}

/* ---------- arquivos (fotos, artes do portfólio, QR) ---------- */

export async function subirArquivo(caminho: string, bytes: ArrayBuffer, tipo: string): Promise<void> {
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
  if (!res.ok) {
    const texto = await res.text();
    throw new Error(`storage ${res.status}: ${texto.slice(0, 300)}`);
  }
}

/** Link para o navegador ver a imagem. O balde é público, então é link direto. */
export function linkPublico(caminho: string): string {
  const limpo = caminho.replace(/^\/+/, "");
  return `${URL_BASE}/storage/v1/object/public/${BALDE}/${limpo}`;
}

/**
 * O site precisa mostrar a imagem no navegador. Guardamos só o caminho
 * ("artes/1712-abc.png") e devolvemos uma URL utilizável:
 * - vazio → ""
 * - já é http(s) → usa como está (link externo que o Mateus colar)
 * - senão → link público do balde
 */
export function urlDaImagem(caminho: string | null | undefined): string {
  if (!caminho) return "";
  if (/^https?:\/\//i.test(caminho) || caminho.startsWith("/")) return caminho;
  if (!configurado) return "";
  return linkPublico(caminho);
}
