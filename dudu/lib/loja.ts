// Dados do Hambúrguer do Du que o cliente troca aqui ou direto no banco.
// O que muda sozinho (promoção, cardápio, fidelidade) vive no banco.

export const casa = {
  nome: "Hambúrguer do Du",
  curto: "o Du",
  desde: 2023,
  frase: "Hambúrguer de bairro, feito na chapa, sem enrolação.",
  endereco: {
    rua: "Rua das Acácias, 1287",
    bairro: "Jardim Vale Verde",
    cidade: "Presidente Prudente",
    uf: "SP",
    cep: "19026-000",
  },
  // Troque pelos números reais do Du antes de publicar.
  zap: "5518996543210",
  zapExibido: "(18) 99654-3210",
  mapa: "https://www.google.com/maps/search/?api=1&query=Rua+das+Ac%C3%A1cias+1287+Presidente+Prudente+SP",
  embed:
    "https://www.google.com/maps?q=Rua%20das%20Ac%C3%A1cias%201287%20Presidente%20Prudente%20SP&output=embed",
  horarios: [
    { dia: "Terça a quinta", hora: "18h às 23h" },
    { dia: "Sexta e sábado", hora: "18h às 00h" },
    { dia: "Domingo", hora: "18h às 23h" },
    { dia: "Segunda", hora: "fechado" },
  ],
  entrega: {
    taxa: 500,
    raio: "até 4 km",
    tempo: "35 a 50 min",
    minimo: 2500,
  },
  retirada: {
    tempo: "20 a 30 min",
  },
  pagamento: "Pix, cartão na entrega e dinheiro",
  fidelidade: {
    meta: 10,
    premio: "um lanche grátis",
  },
} as const;

export const selosCurtidos = [
  "2 anos de chapa quente",
  "Bairro Vale Verde",
  "Entrega em 4 km",
  "Pix, cartão e dinheiro",
];

export function precoBRL(v: number) {
  return (v / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function soDigitos(t: string) {
  return (t || "").replace(/\D/g, "");
}

export function telefoneBonito(t: string) {
  const d = soDigitos(t);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return t;
}

export function linkZap(texto: string) {
  return `https://wa.me/${casa.zap}?text=${encodeURIComponent(texto)}`;
}

/** Dia da semana em São Paulo, 0 = domingo. */
export function diaDeHoje() {
  const agora = new Date(
    new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" })
  );
  return agora.getDay();
}

export const nomesDia = [
  "domingo",
  "segunda",
  "terça",
  "quarta",
  "quinta",
  "sexta",
  "sábado",
];
