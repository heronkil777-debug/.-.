/**
 * ============================================================
 *  BALCÃO 6 — o que muda de um dia para o outro está aqui.
 *  Trocar os valores e publicar. Nada de mexer em código.
 * ============================================================
 */

/* ------------------------------------------------------------
 *  1. HOJE NO BALCÃO
 * ---------------------------------------------------------- */

/**
 * A data do serviço, escrita do jeito que se fala.
 * É ela que aparece no site — não a data do servidor, porque o
 * menu é sempre o de hoje, decidido na peixaria de manhã.
 */
export const dataDeHoje = "quinta, 5 de dezembro";

/** Quantos lugares dos seis ainda estão livres nesta noite. */
export const lugaresLivres: number = 2;

/** Total de lugares no balcão. Não muda: o balcão é de seis. */
export const totalDeLugares: number = 6;

/** Horários de entrada. Cada turno é de 2 horas, para o peixe não esquentar. */
export const turnos = ["19:00", "19:30", "20:00", "20:30", "21:00", "21:30"];

/* ------------------------------------------------------------
 *  2. MENU DO DIA
 *  Cada peça: nome, de onde veio, preço e quantas sobraram.
 *  Sobrar 0 = "acabou" (aparece apagada, ninguém pede o que não tem).
 * ---------------------------------------------------------- */

export const peixes = {
  /** Uma linha que só existe hoje. É o que diz que o menu mudou. */
  doDia: "Hoje o peixe chegou de manhã: robalo de cativeiro do litoral norte e atum da costa de Santa Catarina.",
};

export const menu = [
  {
    grupo: "Do balcão, na hora",
    descricao: "Cortado na sua frente. É só isso que eu sirvo.",
    pecas: [
      { nome: "Robalo", origem: "litoral norte de SP", preco: 18, sobraram: 9, nota: "Fatia fina, com sal e um toque de limão. O peixe do dia." },
      { nome: "Atum", origem: "costa de Santa Catarina", preco: 22, sobraram: 6, nota: "Corte mais grosso, temperatura da sala. Sem molho por cima." },
      { nome: "Camarão", origem: "litoral de Ubatuba", preco: 20, sobraram: 0, nota: "Branqueado na hora, ainda quente no arroz." },
      { nome: "Polvo", origem: "costa do Paraná", preco: 24, sobraram: 3, nota: "Cozido devagar desde a tarde, finalizado na chapa." },
    ],
  },
  {
    grupo: "Enrolados, só os que eu defendo",
    descricao: "Três. Não tem quinze, e não vai ter.",
    pecas: [
      { nome: "Negi-toro", origem: "atum e cebolinha", preco: 26, sobraram: 5, nota: "Arroz por fora, atum batido com cebolinha. Sem maionese." },
      { nome: "Salmão e shiso", origem: "salmão do Chile, shiso da horta", preco: 24, sobraram: 7, nota: "A folha de shiso corta a gordura do salmão. Não substitui por alface." },
      { nome: "Pepino e gergelim", origem: "horta do bairro", preco: 16, sobraram: 12, nota: "Vegetariano de verdade: pepino, gergelim tostado e arroz." },
    ],
  },
  {
    grupo: "Para dividir antes",
    descricao: "Pouca coisa. O balcão é o prato principal.",
    pecas: [
      { nome: "Missoshiru", origem: "dashi feito aqui", preco: 12, sobraram: 20, nota: "Caldo de kombu e bonito, missô branco. Sem tabela de ingredientes." },
      { nome: "Sunomono", origem: "pepino da horta", preco: 14, sobraram: 10, nota: "Pepino em fatia fina, vinagre de arroz e gergelim." },
      { nome: "Chá verde", origem: "sencha", preco: 8, sobraram: 30, nota: "Infinita a xícara. Peça quando quiser." },
    ],
  },
];

/* ------------------------------------------------------------
 *  3. O QUE EU NÃO FAÇO
 *  É a única seção "de opinião" do site — e é de propósito.
 * ---------------------------------------------------------- */

export const naoFaco = [
  { item: "Cream cheese em tudo", razao: "Tapa o gosto do peixe. Se o peixe é bom, não precisa de nada em cima." },
  { item: "Roll com quinze molhos", razao: "Não dá para sentir o que está comendo. Aqui são no máximo dois ingredientes por peça." },
  { item: "Peça comemorativa com nome de vulcão", razao: "Se você precisa de um nome bonito, o peixe não estava bom." },
  { item: "Rodízio", razao: "Rodízio é pressa. Eu corto na sua frente, no tempo que o peixe pede." },
  { item: "Delivery", razao: "Arroz esfria, alga amolece. Não vou mandar no carro um trabalho de onze anos." },
  { item: "Sushi para criança fazer pose", razao: "Pode vir com criança, mas ela come o mesmo que você. Sem nuggets." },
];

/* ------------------------------------------------------------
 *  4. RESERVA
 * ---------------------------------------------------------- */

export const reserva = {
  /** Quantas pessoas por reserva, no máximo. O balcão é de seis. */
  maxPessoas: 4,
  /** Até quando dá para reservar antes do serviço. */
  antecedencia: "até as 18h do mesmo dia",
};

/* ------------------------------------------------------------
 *  5. CONTATO E ENDEREÇO  (dados reais que o Tomo passou)
 * ---------------------------------------------------------- */

export const lugar = {
  nome: "Balcão 6",
  endereco: "Rua das Acácias, 120",
  bairro: "Vila Nova",
  cidade: "São Paulo / SP",
  telefoneVisivel: "(11) 91234-5678",
  telefone: "+5511912345678",
  whatsapp: "5511912345678",
  dias: "terça a domingo",
  horario: "19h às 23h",
  /** Nada de história de tradição. Uma frase sobre cozinha e peixe. */
  frase: "Arroz quente, peixe cortado na hora e alguém olhando o que eu faço. É o que vende o balcão.",
  capacidade: 6,
};

/* ------------------------------------------------------------
 *  Daqui pra baixo é conta. Pode ignorar.
 * ---------------------------------------------------------- */

export const temLugar = lugaresLivres > 0;
export const ultimosLugares = lugaresLivres > 0 && lugaresLivres <= 2;

export const precoBRL = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const linkZap = (texto = `Oi, Tomo. Vi o site do ${lugar.nome}.`) =>
  `https://wa.me/${lugar.whatsapp}?text=${encodeURIComponent(texto)}`;

export const linkReserva = (pessoas: number, horario: string) =>
  linkZap(
    `Oi, Tomo. Queria reservar ${pessoas} ${pessoas === 1 ? "lugar" : "lugares"} no balcão às ${horario}, ${dataDeHoje}.`,
  );

export const linkMapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${lugar.endereco}, ${lugar.bairro}, ${lugar.cidade}`,
)}`;

/** Quantas peças ainda existem no total — usado no topo e no rodapé. */
export const pecasRestantes = menu.reduce(
  (soma, grupo) => soma + grupo.pecas.reduce((s, p) => s + p.sobraram, 0),
  0,
);
