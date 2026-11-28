import type { Prova } from "./types";

/**
 * Espelho das provas do seed (supabase/migrations/0002_seed.sql).
 * Usado SOMENTE em desenvolvimento, quando o banco não responde —
 * para o design continuar inspecionável offline. Em produção
 * (next build / Vercel) nunca é importado.
 */
type Linha = [
  lote: string,
  produtor: string,
  regiao: string,
  estado: string,
  altitude: number,
  variedade: string,
  processo: string,
  torra: string,
  data: string,
  metodo: string,
  dose: number,
  agua: number,
  temp: number,
  tempo: number,
  moagem: string,
  notas: [number, number, number, number, number],
  comentario: string,
];

const LINHAS: Linha[] = [
  ["Reserva do Vale", "Sítio Serra Alta", "Serra da Mantiqueira", "MG", 1180, "Catuaí 144", "fermentacao anaerobica", "media clara", "2026-10-20", "v60", 15, 240, 93, 165, "media fina", [9.0, 8.6, 8.2, 9.2, 8.8], "Doçura abre antes da acidez; final longo."],
  ["Reserva do Vale", "Sítio Serra Alta", "Serra da Mantiqueira", "MG", 1180, "Catuaí 144", "fermentacao anaerobica", "media clara", "2026-10-24", "espresso", 18, 40, 92, 28, "fina", [8.6, 8.9, 9.0, 8.4, 8.2], "Bomba em 28s; acidez de tangerina domina."],
  ["Lote da Nascente", "Sítio Serra Alta", "Serra da Mantiqueira", "MG", 1180, "Bourbon Amarelo", "cereja descascado", "media", "2026-10-18", "aeropress", 16, 220, 88, 120, "media fina", [8.2, 7.6, 8.0, 8.4, 7.8], "Caramelo claro, corpo cremoso."],
  ["Cerrado Clássico", "Fazenda Meia-Lua", "Cerrado Mineiro", "MG", 980, "Mundo Novo", "natural", "media", "2026-10-15", "prensa francesa", 20, 300, 94, 240, "grossa", [7.8, 6.9, 8.6, 8.0, 7.6], "Seguro e redondo; pouca acidez."],
  ["Meia-Lua Honey", "Fazenda Meia-Lua", "Cerrado Mineiro", "MG", 980, "Acaiá", "honey", "media clara", "2026-10-22", "v60", 15, 250, 92, 180, "media", [8.4, 8.0, 7.8, 8.6, 8.2], "Mel evidente, damasco ao esfriar."],
  ["Caparaó Geisha", "Sítio Canaã", "Caparaó", "ES", 1250, "Geisha", "fermentacao anaerobica", "clara", "2026-10-25", "v60", 14, 250, 94, 195, "media fina", [9.4, 9.0, 7.4, 9.2, 9.0], "Jasmim no aroma; pêssego do início ao fim."],
  ["Caparaó Geisha", "Sítio Canaã", "Caparaó", "ES", 1250, "Geisha", "fermentacao anaerobica", "clara", "2026-10-26", "sifao", 18, 260, 91, 150, "media", [9.2, 8.8, 7.8, 9.0, 8.8], "Corpo maior que no V60, sem perder o floral."],
  ["Mogiana Tradição", "Fazenda Vale Verde", "Alta Mogiana", "SP", 890, "Catuaí Amarelo", "semi-lavado", "media", "2026-10-12", "moka", 14, 150, 95, 120, "fina", [7.4, 7.0, 8.2, 7.6, 7.2], "Moka puxa amargor; reduzir tempo."],
  ["Chapada Flor", "Sítio Boa Esperança", "Chapada Diamantina", "BA", 1100, "Pacamara", "fermentacao induzida", "clara", "2026-10-27", "v60", 15, 255, 93, 190, "media fina", [8.8, 8.4, 7.6, 9.0, 8.6], "Flor de laranjeira e manga madura."],
  ["Três Rios Diário", "Fazenda Três Rios", "Sul de Minas", "MG", 760, "Topázio", "natural", "media escura", "2026-10-10", "espresso", 18, 45, 92, 26, "fina", [7.2, 6.6, 8.8, 7.4, 7.0], "Chocolate amargo com tabaco no final."],
  ["Três Rios Diário", "Fazenda Três Rios", "Sul de Minas", "MG", 760, "Topázio", "natural", "media escura", "2026-10-13", "cold brew", 60, 600, 22, 50400, "grossa", [7.6, 6.4, 8.4, 7.8, 7.6], "18h na geladeira; doçura aparece bem."],
];

export const PROVAS_DEMO: Prova[] = LINHAS.map((l, i) => {
  const [
    lote, produtor, regiao, estado, altitude, variedade, processo, torra,
    data, metodo, dose, agua, temp, tempo, moagem, notas, comentario,
  ] = l;

  return {
    id: `demo-${String(i + 1).padStart(2, "0")}`,
    data,
    provador: "casa",
    metodo,
    dose_g: dose,
    agua_ml: agua,
    temp_c: temp,
    tempo_s: tempo,
    moagem,
    ratio: Number((agua / dose).toFixed(2)),
    total: Number((((notas[0] + notas[1] + notas[2] + notas[3] + notas[4]) / 5) * 10).toFixed(1)),
    comentario,
    nota_aroma: notas[0],
    nota_acidez: notas[1],
    nota_corpo: notas[2],
    nota_docura: notas[3],
    nota_final: notas[4],
    lote_id: `lote-${i + 1}`,
    lote,
    variedade,
    processo,
    torra,
    safra: "2026",
    produtor,
    regiao,
    estado,
    altitude_m: altitude,
  };
}).sort((a, b) => (a.data < b.data ? 1 : -1));
