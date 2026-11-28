export type Prova = {
  id: string;
  data: string;
  provador: string;
  metodo: string;
  dose_g: number | null;
  agua_ml: number | null;
  temp_c: number | null;
  tempo_s: number | null;
  moagem: string | null;
  ratio: number | null;
  total: number;
  comentario: string | null;
  nota_aroma: number;
  nota_acidez: number;
  nota_corpo: number;
  nota_docura: number;
  nota_final: number;
  lote_id: string;
  lote: string;
  variedade: string;
  processo: string;
  torra: string;
  safra: string | null;
  produtor: string;
  regiao: string;
  estado: string;
  altitude_m: number | null;
};

export const METODOS = [
  "v60",
  "aeropress",
  "espresso",
  "prensa francesa",
  "moka",
  "sifao",
  "cold brew",
] as const;

export const ATRIBUTOS = [
  { chave: "nota_aroma", nome: "Aroma" },
  { chave: "nota_acidez", nome: "Acidez" },
  { chave: "nota_corpo", nome: "Corpo" },
  { chave: "nota_docura", nome: "Doçura" },
  { chave: "nota_final", nome: "Final" },
] as const;

export function formatarData(iso: string): string {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a.slice(2)}`;
}

export function formatarNota(n: number): string {
  return n.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function formatarTempo(s: number | null): string | null {
  if (!s) return null;
  if (s >= 3600) return `${Math.round(s / 3600)} h`;
  const m = Math.floor(s / 60);
  const resto = s % 60;
  if (m && resto) return `${m} min ${resto} s`;
  if (m) return `${m} min`;
  return `${resto} s`;
}
