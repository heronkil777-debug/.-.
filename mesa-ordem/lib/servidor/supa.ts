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

/**
 * O app chama o atributo de "agilidade" (é o nome no livro). No banco a coluna
 * se chama "agi". A tradução fica aqui, num lugar só, para as telas e as rotas
 * continuarem falando a língua do livro.
 */
const COLUNAS: Record<string, string> = { agilidade: "agi" };

export function paraBanco(campo: string): string {
  return COLUNAS[campo] ?? campo;
}

/**
 * O contrário: o motor de regras fala camelCase (trilhaPv) e a linha do banco
 * fala snake_case (trilha_pv). Em vez de espalhar conversão por seis telas de
 * cálculo de PV, todo mundo passa por aqui.
 */
export function doBanco<T>(linha: T): T {
  if (!linha || typeof linha !== "object") return linha;
  const l = linha as Record<string, unknown>;
  const fora: Record<string, unknown> = { ...l };
  if (!("agilidade" in fora) && "agi" in fora) fora.agilidade = l.agi;
  if ("trilha_pv" in fora) fora.trilhaPv = Number(fora.trilha_pv ?? 0);
  if ("trilha_pe" in fora) fora.trilhaPe = Number(fora.trilha_pe ?? 0);
  if ("trilha_san" in fora) fora.trilhaSan = Number(fora.trilha_san ?? 0);
  return fora as T;
}

/** Traduz um objeto ou uma lista vinda do banco para os nomes do app. */
function traduzir(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map((v) => traduzir(v));
  return doBanco(valor);
}

/** Traduz o que vai ser gravado (só a coluna do atributo muda de nome). */
function paraOBanco(dados: unknown): unknown {
  if (Array.isArray(dados)) return dados.map((d) => paraOBanco(d));
  if (!dados || typeof dados !== "object") return dados;
  const { agilidade, trilhaPv, trilhaPe, trilhaSan, ...resto } = dados as Record<string, unknown>;
  const fora: Record<string, unknown> = { ...resto };
  if (agilidade !== undefined) fora.agi = agilidade;
  if (trilhaPv !== undefined) fora.trilha_pv = trilhaPv;
  if (trilhaPe !== undefined) fora.trilha_pe = trilhaPe;
  if (trilhaSan !== undefined) fora.trilha_san = trilhaSan;
  return fora;
}

export async function buscar<T>(caminho: string): Promise<T> {
  const res = await fetch(`${URL_BASE}/rest/v1/${caminho}`, {
    headers: cabecalhos(),
    cache: "no-store",
  });
  return traduzir(await ler<T>(res)) as T;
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
    body: JSON.stringify(paraOBanco(dados)),
  });
  return traduzir(await ler<T>(res)) as T;
}

export async function alterar<T>(
  tabela: string,
  filtro: string,
  dados: unknown,
): Promise<T[]> {
  const res = await fetch(`${URL_BASE}/rest/v1/${tabela}?${filtro}`, {
    method: "PATCH",
    headers: cabecalhos({ Prefer: "return=representation" }),
    body: JSON.stringify(paraOBanco(dados)),
  });
  return (await traduzir(await ler<T[]>(res))) as T[];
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
