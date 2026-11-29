/**
 * Dados do site — um lugar só para trocar.
 *
 * ATENÇÃO: telefone, endereço, horário, preços e textos abaixo são de exemplo,
 * escritos para caber no perfil que o cliente descreveu. Antes de publicar de
 * verdade, substituir pelos dados reais do Marcão.
 */

export const negocio = {
  nome: "Fornalha",
  assinatura: "forno a lenha",
  desde: 2018,
  frase: "Pizza de verdade, tirada do fogo na sua frente.",
  descricaoCurta:
    "Pizzaria artesanal há 8 anos no bairro. Forno a lenha de verdade, massa aberta na mão, comida feita na hora.",
  // Trocar pelo número real: 55 + DDD + número, só dígitos.
  whatsapp: "5518988771234",
  whatsappExibicao: "(18) 98877-1234",
  email: "contato@fornalha.com.br",
  endereco: {
    rua: "Rua Coronel Albino, 312",
    bairro: "Vila Formosa",
    cidade: "Presidente Prudente",
    uf: "SP",
    referencia: "Meio quarteirão depois da praça da Vila Formosa, portão de madeira.",
  },
  horarios: [
    { dias: "Terça a quinta", horas: "18h – 23h" },
    { dias: "Sexta e sábado", horas: "18h – 23h30" },
    { dias: "Domingo", horas: "18h – 22h30" },
    { dias: "Segunda", horas: "fechado" },
  ],
  servico: {
    salao: "Sem reserva na maioria dos dias. Grupos acima de 8 pessoas, avise no WhatsApp.",
    retirada: "Peça pelo WhatsApp e retire no balcão. Sem taxa.",
    delivery: "Somente no bairro, taxa de R$ 6. Tempo médio de 40 a 50 min.",
  },
} as const;

export function linkWhatsApp(texto: string): string {
  return `https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent(texto)}`;
}

export const linkMapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${negocio.endereco.rua} ${negocio.endereco.bairro} ${negocio.endereco.cidade}`,
)}`;

export const linkOpenStreetMap = `https://www.openstreetmap.org/search?query=${encodeURIComponent(
  `${negocio.endereco.rua} ${negocio.endereco.bairro} ${negocio.endereco.cidade}`,
)}`;

export interface Prato {
  nome: string;
  preco: number;
  ingredientes: string;
  destaque?: boolean;
}

export interface GrupoCardapio {
  id: string;
  titulo: string;
  nota: string;
  pratos: Prato[];
}

export const cardapio: GrupoCardapio[] = [
  {
    id: "tradicionais",
    titulo: "Tradicionais",
    nota: "As de sempre, feitas do jeito que devem ser.",
    pratos: [
      {
        nome: "Margherita",
        preco: 42,
        ingredientes:
          "Molho de tomate italiano, mozzarella de búfala, manjericão fresco, azeite e flor de sal.",
        destaque: true,
      },
      {
        nome: "Marinara",
        preco: 34,
        ingredientes: "Molho de tomate, alho laminado, orégano, azeite. Sem queijo — como em Nápoles.",
      },
      {
        nome: "Calabresa",
        preco: 45,
        ingredientes: "Molho, mozzarella, calabresa artesanal fatiada grossa, cebola roxa e orégano.",
      },
      {
        nome: "Portuguesa da casa",
        preco: 48,
        ingredientes: "Molho, mozzarella, presunto, ovo, cebola, azeitona preta e pimentão.",
      },
      {
        nome: "Quatro Queijos",
        preco: 52,
        ingredientes: "Mozzarella, gorgonzola, parmesão de 12 meses e provolone defumado.",
      },
      {
        nome: "Napolitana",
        preco: 46,
        ingredientes: "Molho, mozzarella, rodelas de tomate, alho, parmesão e manjericão.",
      },
    ],
  },
  {
    id: "especiais",
    titulo: "Especiais da casa",
    nota: "Criações nossas. Só existem aqui.",
    pratos: [
      {
        nome: "Fornalha",
        preco: 59,
        ingredientes:
          "Mozzarella, linguiça artesanal na brasa, cebola caramelizada no vinho e queijo canastra ralado na hora.",
        destaque: true,
      },
      {
        nome: "Fumo",
        preco: 56,
        ingredientes: "Base de creme de leite fresco, provolone defumado, cogumelo paris fresco e tomilho.",
      },
      {
        nome: "Brasa",
        preco: 58,
        ingredientes: "Molho, mozzarella, pimenta biquinho, carne seca desfiada e cheiro-verde.",
      },
      {
        nome: "Serra",
        preco: 54,
        ingredientes: "Mozzarella, abobrinha fatiada fina, alho-poró, parmesão e raspas de limão-siciliano.",
      },
      {
        nome: "Ortolana",
        preco: 50,
        ingredientes:
          "Molho, mozzarella, berinjela, abobrinha, pimentão e tomate assados no forno antes de ir pra pizza.",
      },
    ],
  },
  {
    id: "doces",
    titulo: "Doces",
    nota: "Mesma massa, 90 segundos no forno. Peça junto — sai quentinha.",
    pratos: [
      {
        nome: "Chocolate e flor de sal",
        preco: 34,
        ingredientes: "Chocolate meio amargo derretido, flor de sal e azeite.",
      },
      { nome: "Romeu e Julieta", preco: 33, ingredientes: "Goiabada derretida e queijo minas frescal." },
      {
        nome: "Banana e canela",
        preco: 33,
        ingredientes: "Banana assada, açúcar mascavo, canela e um fio de doce de leite.",
      },
    ],
  },
  {
    id: "bebidas",
    titulo: "Bebidas",
    nota: "Cerveja gelada, vinho da casa e refrigerante de garrafa.",
    pratos: [
      {
        nome: "Chope artesanal 300ml",
        preco: 12,
        ingredientes: "Pilsen de produtor local. Pergunte o rótulo da semana.",
      },
      { nome: "Vinho da casa — taça", preco: 16, ingredientes: "Tinto italiano, servido na temperatura da sala." },
      { nome: "Refrigerante de garrafa", preco: 8, ingredientes: "Cola, guaraná ou laranja, 600ml." },
      { nome: "Água com gás", preco: 6, ingredientes: "Garrafa 500ml." },
    ],
  },
];

export function precoBRL(valor: number): string {
  return `R$ ${valor}`;
}
