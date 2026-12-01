/**
 * Brasa Crua — tudo que muda de um dia para o outro está neste arquivo.
 * Não precisa mexer em nenhum outro.
 */

export const casa = {
  nome: "Brasa Crua",
  tipo: "churrascaria de quintal",
  endereco: "Avenida dos Ipês, 450",
  bairro: "Jardim Paraíso",
  cidade: "Presidente Prudente",
  estado: "SP",
  telefone: "(18) 99876-5432",
  /** só dígitos, com 55 na frente, para o link do WhatsApp */
  zap: "5518998765432",
  dias: "sexta a domingo",
  horario: "12h às 22h",
  horarioNota: "ou até acabar a carne",
  /** o que aparece logo abaixo do nome, na capa */
  chamada:
    "Três fogareiros de tijolo que eu mesmo levantei. Grelha de ferro fundido de 80 centímetros. Carne desde os dezenove anos.",
  frase:
    "Carne não sai da minha brasa do jeito que o cliente quer. Sai do jeito que ela tem que sair.",
  estacionamento: "Estacionamento na rua, sem vaga reservada.",
  entrega: "Não tem delivery. A carne não aguenta a moto.",
} as const;

/* ------------------------------------------------------------------ */
/* Estado da brasa — é isso que o site mostra no topo.                  */
/* ------------------------------------------------------------------ */

export const brasa = {
  /** hora em que o Dedé atualizou a página pela última vez */
  atualizado: "13h05",
  dia: "sexta",
  /**
   * Quando a carne acaba antes da hora, troque para true.
   * A página inteira passa a abrir com a faixa "acabou a carne".
   */
  acabou: false,
  proximaLeva: "17h30",
} as const;

export type Estado = "no-fogo" | "saindo" | "acabou";

export type Leva = {
  corte: string;
  peso: string;
  /** hora prevista de saída da brasa */
  sai: string;
  desde: string;
  ponto: string;
  estado: Estado;
};

/** O que está no fogo agora, na ordem em que sai. */
export const levas: Leva[] = [
  {
    corte: "Costela bovina",
    peso: "1 kg",
    sai: "13:00",
    desde: "09:20",
    ponto: "desmanchando no garfo",
    estado: "saindo",
  },
  {
    corte: "Picanha",
    peso: "350, 450 ou 600 g",
    sai: "13:20",
    desde: "12:30",
    ponto: "ao ponto, miolo rosado",
    estado: "no-fogo",
  },
  {
    corte: "Fraldinha",
    peso: "400 g",
    sai: "14:30",
    desde: "13:40",
    ponto: "fibra soltando, suco no prato",
    estado: "no-fogo",
  },
  {
    corte: "Costela bovina",
    peso: "1 kg · segunda leva",
    sai: "15:30",
    desde: "10:40",
    ponto: "desmanchando no garfo",
    estado: "no-fogo",
  },
  {
    corte: "Linguiça toscana",
    peso: "120 g a unidade",
    sai: "na hora",
    desde: "grelha quente o dia todo",
    ponto: "estufada, tripa estalando",
    estado: "no-fogo",
  },
];

/** O que já saiu da brasa hoje. */
export const acabaram: { corte: string; hora: string; volta: string }[] = [
  { corte: "Picanha · primeira leva", hora: "12:55", volta: "13:20" },
  { corte: "Fraldinha · leva da manhã", hora: "12:40", volta: "14:30" },
];

/* ------------------------------------------------------------------ */
/* Cortes                                                              */
/* ------------------------------------------------------------------ */

export type Opcao = {
  /** como aparece no botão e no pedido: "600 g" */
  rotulo: string;
  /** peso em gramas, quando é vendido por peso */
  gramas?: number;
  /** em centavos, sempre inteiro */
  centavos: number;
};

export type Corte = {
  id: string;
  nome: string;
  /** por quilo, em centavos — undefined quando é vendido por unidade */
  porKg?: number;
  opcoes: Opcao[];
  texto: string;
};

export const cortes: Corte[] = [
  {
    id: "picanha",
    nome: "Picanha",
    porKg: 12990,
    opcoes: [
      { rotulo: "350 g", gramas: 350, centavos: 4547 },
      { rotulo: "450 g", gramas: 450, centavos: 5846 },
      { rotulo: "600 g", gramas: 600, centavos: 7794 },
    ],
    texto:
      "Quarenta minutos de brasa forte, virada uma vez só. Sai sempre ao ponto: miolo rosado, capa de gordura crocante. Vem com farofa de bacon e vinagrete.",
  },
  {
    id: "fraldinha",
    nome: "Fraldinha",
    porKg: 9990,
    opcoes: [{ rotulo: "400 g", gramas: 400, centavos: 3996 }],
    texto:
      "Vinte e cinco minutos em fogo médio, até a fibra soltar mas ainda soltar suco no prato. Vem fatiada na tábua, com vinagrete e pão de alho.",
  },
  {
    id: "costela",
    nome: "Costela bovina",
    porKg: 8990,
    opcoes: [{ rotulo: "1 kg", gramas: 1000, centavos: 8990 }],
    texto:
      "Quatro horas em fogo baixo, longe da chama, até desmanchar no garfo. Sai na tábua com farofa e vinagrete. Bem passada? Ela já é.",
  },
  {
    id: "linguica",
    nome: "Linguiça toscana",
    opcoes: [
      { rotulo: "1 un · 120 g", centavos: 1250 },
      { rotulo: "2 un · 240 g", centavos: 2500 },
      { rotulo: "3 un · 360 g", centavos: 3750 },
    ],
    texto:
      "Feita aqui: 70% pernil, 30% gordura, tripa natural. Doze minutos na grelha até estufar e pingar. Vem com pão de alho e vinagrete.",
  },
];

/* ------------------------------------------------------------------ */
/* Porções de quintal                                                  */
/* ------------------------------------------------------------------ */

export const porcoes: { nome: string; peso: string; centavos: number; nota: string }[] = [
  {
    nome: "Farofa de bacon",
    peso: "200 g",
    centavos: 1800,
    nota: "Bacon em cubo, cebola e farinha de mandioca torrada na hora.",
  },
  {
    nome: "Vinagrete de tomate sem pele",
    peso: "250 g",
    centavos: 1400,
    nota: "Tomate sem pele, cebola branca, cheiro-verde, vinagre e azeite.",
  },
  {
    nome: "Pão de alho",
    peso: "300 g · 6 fatias",
    centavos: 2200,
    nota: "Fermentação de 24 horas, assado na brasa antes de sair.",
  },
  {
    nome: "Arroz de forno",
    peso: "300 g",
    centavos: 2000,
    nota: "Arroz com queijo e creme, gratinado no forno de tijolo.",
  },
];

/* ------------------------------------------------------------------ */
/* Regras da casa                                                      */
/* ------------------------------------------------------------------ */

export const regras = {
  abertura: [
    "Não faço molho pronto.",
    "Não reaproveito carne do dia anterior.",
  ],
  itens: [
    {
      titulo: "Ponto não se discute",
      texto:
        "Picanha sai ao ponto, costela desmanchando. Pedir bem passado não muda nada: quem quer carne seca procura outro lugar.",
    },
    {
      titulo: "Reserva sem pagamento não fica de pé",
      texto:
        "A peça só fica separada depois do pagamento. Sem sinal, ela volta pra brasa e pro próximo da fila.",
    },
    {
      titulo: "Não sai carne crua",
      texto:
        "Não vendo peça pra levar e assar em casa. Tudo que sai daqui já passou pela minha grelha.",
    },
    {
      titulo: "Cancelamento até 2 horas antes",
      texto:
        "Depois disso a carne já está no fogo e não tem como voltar. Cancelou em cima da hora, paga do mesmo jeito.",
    },
  ],
} as const;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** 12990 → "R$ 129,90" */
export function precoBRL(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/** 13:20 → "13h20", só para texto corrido */
export function horaCurta(hora: string): string {
  return hora.includes(":") ? hora.replace(":", "h") : hora;
}

export function linkZap(mensagem?: string): string {
  const base = `https://wa.me/${casa.zap}`;
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base;
}

export function linkMapa(): string {
  const alvo = `${casa.endereco}, ${casa.bairro}, ${casa.cidade} - ${casa.estado}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(alvo)}`;
}

export const temBrasa = !brasa.acabou;
