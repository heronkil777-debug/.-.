/**
 * ============================================================
 *  ÚLTIMA CHAPA — o que muda a cada noite está aqui.
 *  Trocar os valores e publicar. Não precisa mexer em mais nada.
 * ============================================================
 */

/* ------------------------------------------------------------
 *  1. O QUE IMPORTA ANTES DO EXPEDIENTE
 * ---------------------------------------------------------- */

/**
 * Quantos ainda tem. É daqui que sai o verde de "tem".
 *  - Coloque o número do lote antes de abrir (ex.: 60).
 *  - Quando o lote acabar, troque por 0. A seção de pedido vira
 *    a comanda carimbada "encerrado por hoje", sozinha.
 *  - Abaixo de 12 o site já avisa que está no fim.
 */
export const restam = 18;

/** O lote inteiro da noite. Aparece na comanda e depois do carimbo. */
export const lotePorNoite = 60;

/**
 * A data desta comanda. Escreva como aparece na boca do povo:
 * "quinta, 4 de dezembro". Não usamos a data do computador — assim
 * o bilhete sempre diz a noite que você escreveu.
 */
export const dataDaNoite = "quinta, 4 de dezembro";

/** Quando a chapa acende. */
export const abreAs = "19h";

/* ------------------------------------------------------------
 *  2. O BURGER DA NOITE
 * ---------------------------------------------------------- */

export const burger = {
  nome: "Dupla Chapa",
  preco: 42,
  /** Uma linha. É o que a pessoa lê primeiro. */
  resumo:
    "Dois discos finos de 70 g, esmagados na chapa quente. Cheddar derretido em cima, cebola caramelizada embaixo, picles da casa e o molho que eu não conto a receita.",
};

/* ------------------------------------------------------------
 *  3. A MONTAGEM — de cima pra baixo, na ordem do sanduíche
 *
 *  Cada camada tem o nome e uma observação sua. É o texto que
 *  aparece quando a pessoa toca na camada. Mantenha a ordem:
 *  pão de cima primeiro, pão de baixo por último.
 * ---------------------------------------------------------- */

export const camadas = [
  {
    nome: "Pão de cima",
    nota: "Brioche assado aqui de manhã. Passo manteiga na chapa antes de fechar — não é detalhe, é o que segura o molho.",
  },
  {
    nome: "Molho da casa",
    nota: "Receita secreta e vai continuar sendo. Tem maionese, mostarda, um pouco de picles picado e pimenta. Se eu contar o resto, perde a graça.",
  },
  {
    nome: "Cebola caramelizada",
    nota: "Duas horas na chapa baixa, com um tico de açúcar mascavo no fim. Quem pede sem, eu pergunto duas vezes.",
  },
  {
    nome: "Cheddar inglês",
    nota: "Duas fatias, tampadas por 30 segundos pra derreter de verdade. Aqui não uso queijo fatiado de pacote.",
  },
  {
    nome: "Dois discos de 70 g",
    nota: "Bola de 70 g, prensada na chapa com a espátula. A borda crocante que sobra é a melhor parte — não jogue fora.",
  },
  {
    nome: "Picles da casa",
    nota: "Esse picles corta a gordura. Sem ele o burger fica pesado da metade pro fim, e eu não gosto disso.",
  },
  {
    nome: "Pão de baixo",
    nota: "Tostado na gordura da carne, de cabeça pra baixo. É o que impede o pão de desmanchar antes do terceiro pedaço.",
  },
];

/* ------------------------------------------------------------
 *  4. OS INGREDIENTES DA NOITE (as fotos)
 *  A ordem aqui é a ordem que aparece na tela. O primeiro
 *  ganha destaque.
 * ---------------------------------------------------------- */

export const ingredientes = [
  {
    foto: "/images/molho.jpg",
    nome: "O molho",
    linha: "Onde eu me divirto. Cada lote sai um pouco diferente — e ninguém reclama.",
    alt: "Bowl de metal com o molho da casa e uma colher, sobre a chapa suja",
  },
  {
    foto: "/images/queijo.jpg",
    nome: "O cheddar",
    linha: "Derretido na chapa, tampado, até escorrer pela borda.",
    alt: "Cheddar derretendo na chapa quente, sendo levantado pela espátula",
  },
  {
    foto: "/images/cebola.jpg",
    nome: "A cebola",
    linha: "Duas horas de chapa baixa. Doce no fim, não no começo.",
    alt: "Cebola caramelizada sendo juntada com a espátula na chapa",
  },
  {
    foto: "/images/picles.jpg",
    nome: "O picles",
    linha: "Feito aqui, em conserva. É o que corta a gordura.",
    alt: "Pote de vidro com picles da casa e duas rodelas caídas no aço",
  },
];

/* ------------------------------------------------------------
 *  5. HORÁRIOS DE RETIRADA
 *  Gerados a partir de abre / última saída, de 15 em 15 min.
 * ---------------------------------------------------------- */

export const retirada = {
  primeira: "19:00",
  ultima: "22:30",
  intervaloMin: 15,
};

/* ------------------------------------------------------------
 *  6. O LUGAR — fica no rodapé, não vira página
 * ---------------------------------------------------------- */

export const lugar = {
  nome: "Última Chapa",
  endereco: "Rua Barão do Rio Branco, 815 — Centro",
  cidade: "Presidente Prudente / SP",
  dias: "quinta a domingo",
  horario: "19h até acabar o lote",
  /** Só retirada no balcão. Sem entrega, sem app, sem taxa. */
  comoFunciona: [
    "Só retirada no balcão.",
    "Sem entrega, sem app, sem taxa de serviço.",
    "Pede aqui e retira no horário que marcou.",
  ],
  whatsapp: "5518991234567",
  whatsappVisivel: "(18) 99123-4567",
  instagram: "@ultimachapa",
  instagramUrl: "https://instagram.com/ultimachapa",
};

/* ------------------------------------------------------------
 *  Daqui pra baixo é só conta. Pode ignorar.
 * ---------------------------------------------------------- */

export const temHoje = restam > 0;
export const noFim = restam > 0 && restam <= 12;

export const precoBRL = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "19:00" -> "20:15", uma lista de horários de retirada */
export const horariosDeRetirada = (() => {
  const paraMin = (h: string) => {
    const [hh, mm] = h.split(":").map(Number);
    return hh * 60 + mm;
  };
  const saida: string[] = [];
  for (
    let m = paraMin(retirada.primeira);
    m <= paraMin(retirada.ultima);
    m += retirada.intervaloMin
  ) {
    const hh = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    saida.push(`${hh}:${mm}`);
  }
  return saida;
})();

/** Link do zap com a mensagem do pedido já escrita. */
export const linkPedido = (quantos: number, horario: string) => {
  const texto = `Oi, Léo. Quero ${quantos} ${burger.nome} pra retirar às ${horario}. Vi no site.`;
  return `https://wa.me/${lugar.whatsapp}?text=${encodeURIComponent(texto)}`;
};

export const linkZap = (texto = "Oi, Léo. Vi o site da Última Chapa.") =>
  `https://wa.me/${lugar.whatsapp}?text=${encodeURIComponent(texto)}`;

export const linkMapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${lugar.endereco}, ${lugar.cidade}`,
)}`;
