/**
 * Matemática do catálogo. Funções puras, sem I/O — é o que os testes provam.
 */

/** Quantas músicas cada artista recebe, na ordem da lista (item 2 da spec). */
export function splitQuota(artistsCount: number, total = 75): number[] {
  if (!Number.isInteger(artistsCount) || artistsCount < 1) {
    throw new Error("artistsCount precisa ser inteiro >= 1");
  }
  if (!Number.isInteger(total) || total < 1) {
    throw new Error("total precisa ser inteiro >= 1");
  }
  const base = Math.floor(total / artistsCount);
  const leftover = total - base * artistsCount;
  return Array.from({ length: artistsCount }, (_, i) => base + (i < leftover ? 1 : 0));
}

/** Diferença em dias entre duas datas YYYY-MM-DD (b − a), tolerante a fuso. */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  const msA = Date.UTC(ay, am - 1, ad);
  const msB = Date.UTC(by, bm - 1, bd);
  return Math.round((msB - msA) / 86_400_000);
}

/** Data YYYY-MM-DD de `offset` dias depois de `date`. */
export function addDays(date: string, offset: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return dt.toISOString().slice(0, 10);
}

/** Data de hoje no fuso informado (IANA), YYYY-MM-DD. */
export function todayIn(timeZone: string, now: Date = new Date()): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(now); // en-CA já devolve YYYY-MM-DD
}

/** PRNG determinístico (mulberry32) — mesmo seed, mesmo catálogo. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seed derivada da data, para o catálogo do dia ser estável. */
export function seedFromDate(date: string): number {
  let h = 2166136261;
  for (const ch of date) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shuffleInPlace<T>(items: T[], rand: () => number): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
