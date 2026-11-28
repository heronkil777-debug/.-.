import type { Prova } from "./types";

/**
 * Agregações do arquivo.
 *
 * Tudo é derivado da mesma lista de provas que vem do Postgres — nenhuma
 * destas funções inventa dado. Se o banco tiver três provas, o ranking tem
 * três linhas e o plano sensorial tem três pontos.
 */

export function media(provas: Prova[]): number {
  if (!provas.length) return 0;
  return provas.reduce((s, p) => s + Number(p.total), 0) / provas.length;
}

export function melhor(provas: Prova[]): Prova | null {
  return provas.reduce<Prova | null>(
    (acc, p) => (acc === null || p.total > acc.total ? p : acc),
    null
  );
}

export function porMetodo(provas: Prova[]) {
  const mapa = new Map<string, Prova[]>();
  for (const p of provas) {
    const lista = mapa.get(p.metodo);
    if (lista) lista.push(p);
    else mapa.set(p.metodo, [p]);
  }

  return [...mapa.entries()]
    .map(([metodo, lista]) => ({
      metodo,
      provas: lista,
      n: lista.length,
      media: media(lista),
      topo: melhor(lista)!.total,
      base: lista.reduce((m, p) => Math.min(m, p.total), lista[0].total),
    }))
    .sort((a, b) => b.media - a.media);
}

export function porProdutor(provas: Prova[]) {
  const mapa = new Map<string, Prova[]>();
  for (const p of provas) {
    const lista = mapa.get(p.produtor);
    if (lista) lista.push(p);
    else mapa.set(p.produtor, [p]);
  }

  return [...mapa.entries()]
    .map(([produtor, lista]) => {
      const primeira = lista[0];
      return {
        produtor,
        slug: slug(produtor),
        provas: lista,
        n: lista.length,
        media: media(lista),
        melhor: melhor(lista)!,
        regiao: primeira.regiao,
        estado: primeira.estado,
        altitude: primeira.altitude_m,
        metodos: [...new Set(lista.map((p) => p.metodo))],
      };
    })
    .sort((a, b) => b.media - a.media);
}

export function porData(provas: Prova[]) {
  const mapa = new Map<string, Prova[]>();
  for (const p of provas) {
    const lista = mapa.get(p.data);
    if (lista) lista.push(p);
    else mapa.set(p.data, [p]);
  }

  return [...mapa.entries()]
    .map(([data, lista]) => ({
      data,
      provas: lista.sort((a, b) => b.total - a.total),
      n: lista.length,
      media: media(lista),
      topo: melhor(lista)!.total,
    }))
    .sort((a, b) => (a.data < b.data ? 1 : -1));
}

/** "Caparaó Geisha (Sítio Canaã)" -> "caparao-geisha-sitio-canaa" */
export function slug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/* --------------------------------------------------------------- o plano */
/* O plano sensorial projeta cada prova em dois atributos. Não é enfeite:
   é a única visão do site onde se vê a forma do arquivo inteiro de uma vez. */

export const EIXOS = [
  { chave: "nota_aroma", nome: "Aroma" },
  { chave: "nota_acidez", nome: "Acidez" },
  { chave: "nota_corpo", nome: "Corpo" },
  { chave: "nota_docura", nome: "Doçura" },
  { chave: "nota_final", nome: "Final" },
] as const;

export type ChaveEixo = (typeof EIXOS)[number]["chave"];

export function normalizarEixo(valor: string | undefined, padrao: ChaveEixo) {
  return EIXOS.some((e) => e.chave === valor) ? (valor as ChaveEixo) : padrao;
}
