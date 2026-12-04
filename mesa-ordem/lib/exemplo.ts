import type { Classe } from "./regras";

/** Amostras do livro com valores aproximados — o mestre edita na biblioteca. */
export const AMEACAS_DO_LIVRO: {
  nome: string;
  vd: string;
  pv: number;
  defesa: number;
  nota: string;
}[] = [
  {
    nome: "Zumbi de Sangue",
    vd: "10",
    pv: 26,
    defesa: 11,
    nota: "Lento, não sente dor. Ataque corpo a corpo 1d6+2. Cai e levanta enquanto tiver sangue.",
  },
  {
    nome: "Zumbi de Sangue (enxame)",
    vd: "40",
    pv: 90,
    defesa: 12,
    nota: "Trate como um só: PV somado. Cada ataque que acerta tira um corpo da horda.",
  },
  {
    nome: "Aberração de Carne",
    vd: "60",
    pv: 130,
    defesa: 15,
    nota: "Braços demais. Dois ataques por rodada, 2d6+4 cada. Resistência a dano físico 5.",
  },
  {
    nome: "Cultista",
    vd: "20",
    pv: 40,
    defesa: 13,
    nota: "Humano com faca e fé. Ritual de 1º círculo. Foge quando a maré vira.",
  },
  {
    nome: "Cultista (líder)",
    vd: "80",
    pv: 150,
    defesa: 16,
    nota: "Rituais de 2º e 3º círculo. Guarda um segredo que vale mais que a vida dele.",
  },
  {
    nome: "Ocultista renegado",
    vd: "50",
    pv: 95,
    defesa: 14,
    nota: "Tinha nome antes. Gasta PE como quem respira. Sanidade alta, corpo fraco.",
  },
  {
    nome: "Existido",
    vd: "100",
    pv: 200,
    defesa: 18,
    nota: "Criatura do Outro Lado presa em carne. Aura de medo: teste de VontadeDT 20 ou abalado.",
  },
  {
    nome: "Cão do Outro Lado",
    vd: "30",
    pv: 55,
    defesa: 15,
    nota: "Rápido, fareja o medo. Investida: move e ataca no mesmo turno.",
  },
  {
    nome: "Sombra",
    vd: "70",
    pv: 110,
    defesa: 17,
    nota: "Só toma dano de fontes paranormais ou de luz forte. Some na penumbra.",
  },
  {
    nome: "Marionete de Carne",
    vd: "45",
    pv: 85,
    defesa: 13,
    nota: "Corpo costurado que obedece. Não fala, mas grita com a voz de quem foi.",
  },
];

/** Três fichas de exemplo para o mestre já abrir a mesa com gente dentro. */
export const PERSONAGENS_EXEMPLO: {
  nome: string;
  jogador: string;
  classe: Classe;
  nex: number;
  agilidade: number;
  forca: number;
  intelecto: number;
  presenca: number;
  vigor: number;
  origem: string;
  nota: string;
  pericias: [string, number][];
  itens: { tipo: string; nome: string; detalhe: string }[];
  poderes: { tipo: string; nome: string; custo: string; descricao: string; circulo?: number }[];
}[] = [
  {
    nome: "Bruna Vidal",
    jogador: "Bruna",
    classe: "combatente",
    nex: 15,
    agilidade: 2,
    forca: 3,
    intelecto: 1,
    presenca: 1,
    vigor: 2,
    origem: "Militar",
    nota: "Ex-fuzileira naval. Não confia em quem não olha nos olhos.",
    pericias: [
      ["Pontaria", 1],
      ["Fortitude", 1],
      ["Luta", 1],
      ["Atletismo", 1],
      ["Percepção", 1],
    ],
    itens: [
      { tipo: "arma", nome: "Pistola .45", detalhe: "2d6, curto, 12 tiros" },
      { tipo: "protecao", nome: "Colete tático", detalhe: "Defesa +3" },
      { tipo: "item", nome: "Lanterna tática", detalhe: "" },
    ],
    poderes: [
      {
        tipo: "poder",
        nome: "Ataque Especial",
        custo: "2 PE",
        descricao: "+5 no teste de ataque ou +5 no dano.",
      },
    ],
  },
  {
    nome: "Padre Anselmo",
    jogador: "Rafa",
    classe: "ocultista",
    nex: 15,
    agilidade: 1,
    forca: 1,
    intelecto: 3,
    presenca: 2,
    vigor: 1,
    origem: "Religioso",
    nota: "Padre que já viu coisa demais. Reza como quem negocia.",
    pericias: [
      ["Ocultismo", 1],
      ["Vontade", 1],
      ["Religião", 1],
      ["Intuição", 1],
      ["Investigação", 1],
    ],
    itens: [
      { tipo: "arma", nome: "Revólver", detalhe: "2d6, curto, 6 tiros" },
      { tipo: "item", nome: "Bíblia gasta", detalhe: "marcada de anotações" },
      { tipo: "item", nome: "Água benta", detalhe: "1 frasco" },
    ],
    poderes: [
      {
        tipo: "ritual",
        nome: "Luz do Medo",
        circulo: 1,
        custo: "2 PE",
        descricao: "Ilumina e força criaturas a hesitar.",
      },
      {
        tipo: "poder",
        nome: "1º Círculo",
        custo: "—",
        descricao: "Aprende rituais de 1º círculo.",
      },
    ],
  },
  {
    nome: "Téo (o Curinga)",
    jogador: "Léo",
    classe: "especialista",
    nex: 10,
    agilidade: 3,
    forca: 1,
    intelecto: 2,
    presenca: 2,
    vigor: 1,
    origem: "Criminoso",
    nota: "Abre qualquer porta. Às vezes a que não devia.",
    pericias: [
      ["Crime", 1],
      ["Furtividade", 1],
      ["Reflexos", 1],
      ["Investigação", 1],
      ["Diplomacia", 1],
      ["Tecnologia", 1],
    ],
    itens: [
      { tipo: "arma", nome: "Faca de caça", detalhe: "1d6+1, leve" },
      { tipo: "item", nome: "Kit de arrombamento", detalhe: "" },
      { tipo: "item", nome: "Câmera velha", detalhe: "" },
    ],
    poderes: [
      {
        tipo: "poder",
        nome: "Eclético",
        custo: "2 PE",
        descricao: "Usa uma perícia como se fosse treinado na cena.",
      },
    ],
  },
];
