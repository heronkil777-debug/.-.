// Reserva: se o banco não responder, o site continua mostrando o cardápio e a
// promoção. Nunca deixar cliente na mão com tela vazia. Quando o banco volta,
// os valores reais (que o Du edita no painel) sobrescrevem isto sozinhos.
import type { Item, Promo } from "./banco";

export const cardapioReserva: Item[] = [
  { id: "du-simples", categoria: "lanche", nome: "Du Simples", descricao: "Blend 160g na chapa, queijo prato, alface, tomate e molho da casa no pão brioche.", preco: 2600, foto: "/images/du-simples.jpg", destaque: true, ativo: true, ordem: 1 },
  { id: "smash-du", categoria: "lanche", nome: "Smash Du", descricao: "Dois discos de 90g bem prensados, queijo americano derretido, cebola e picles.", preco: 2400, foto: "/images/smash-du.jpg", destaque: true, ativo: true, ordem: 2 },
  { id: "du-duplo", categoria: "lanche", nome: "Du Duplo", descricao: "Dois blends de 160g, dobro de queijo, bacon e molho especial. Pra quem tem fome de verdade.", preco: 3600, foto: "/images/du-duplo.jpg", destaque: true, ativo: true, ordem: 3 },
  { id: "bacon-do-du", categoria: "lanche", nome: "Bacon do Du", descricao: "Blend 160g, cheddar, bacon crocante em fatia grossa e maionese defumada.", preco: 3200, foto: "/images/bacon-do-du.jpg", destaque: false, ativo: true, ordem: 4 },
  { id: "cheddar-cremoso", categoria: "lanche", nome: "Cheddar Cremoso", descricao: "Blend 160g afogado em cheddar cremoso quente, cebola caramelizada e pão brioche.", preco: 3300, foto: "/images/cheddar-cremoso.jpg", destaque: false, ativo: true, ordem: 5 },
  { id: "onion-du", categoria: "lanche", nome: "Onion Du", descricao: "Blend 160g, anéis de cebola empanados na hora, queijo e molho barbecue da casa.", preco: 3000, foto: "/images/onion-du.jpg", destaque: false, ativo: true, ordem: 6 },
  { id: "costela-do-du", categoria: "lanche", nome: "Costela do Du", descricao: "Costela desfiada cozida por 8 horas, queijo prato e vinagrete no pão rústico.", preco: 3800, foto: "/images/costela-do-du.jpg", destaque: false, ativo: true, ordem: 7 },
  { id: "veggie-do-du", categoria: "lanche", nome: "Veggie do Du", descricao: "Burger de grão-de-bico e cogumelo, queijo, rúcula e maionese de ervas.", preco: 2800, foto: "/images/veggie-do-du.jpg", destaque: false, ativo: true, ordem: 8 },
  { id: "batata", categoria: "porcao", nome: "Batata Frita", descricao: "Porção de batata rústica com sal grosso e páprica. Serve 2.", preco: 2200, foto: null, destaque: false, ativo: true, ordem: 9 },
  { id: "batata-cheddar", categoria: "porcao", nome: "Batata com Cheddar e Bacon", descricao: "Batata rústica coberta com cheddar cremoso e bacon em cubos. Serve 3.", preco: 3200, foto: null, destaque: false, ativo: true, ordem: 10 },
  { id: "refri-lata", categoria: "bebida", nome: "Refrigerante lata", descricao: "Coca-Cola, Guaraná ou Sprite. 350ml, gelado.", preco: 700, foto: null, destaque: false, ativo: true, ordem: 11 },
  { id: "refri-2l", categoria: "bebida", nome: "Refrigerante 2 litros", descricao: "Coca-Cola ou Guaraná. Pra dividir na mesa.", preco: 1400, foto: null, destaque: false, ativo: true, ordem: 12 },
  { id: "suco", categoria: "bebida", nome: "Suco natural", descricao: "Laranja, limão ou maracujá, feito na hora. 500ml.", preco: 1200, foto: null, destaque: false, ativo: true, ordem: 13 },
  { id: "cerveja", categoria: "bebida", nome: "Cerveja long neck", descricao: "Gelada. Pergunte os rótulos do dia.", preco: 1000, foto: null, destaque: false, ativo: true, ordem: 14 },
];

export const promosReserva: Promo[] = [
  { dia: 0, titulo: "Domingo do Du", descricao: "O Du Duplo com batata rústica inclusa.", preco_de: 4200, preco_por: 3500, ativo: true },
  { dia: 1, titulo: "Segunda sem miséria", descricao: "Smash Du + refrigerante lata.", preco_de: 3100, preco_por: 2500, ativo: true },
  { dia: 2, titulo: "Terça do Cheddar", descricao: "Cheddar Cremoso com batata pequena.", preco_de: 4000, preco_por: 3200, ativo: true },
  { dia: 3, titulo: "Quarta em dobro", descricao: "Du Duplo pela metade do preço. Só hoje, só no site.", preco_de: 3600, preco_por: 1800, ativo: true },
  { dia: 4, titulo: "Quinta do Bacon", descricao: "Bacon do Du + cerveja long neck.", preco_de: 4200, preco_por: 3400, ativo: true },
  { dia: 5, titulo: "Sexta da Costela", descricao: "Costela do Du + batata rústica.", preco_de: 4800, preco_por: 3900, ativo: true },
  { dia: 6, titulo: "Sábado do Combo", descricao: "Dois Du Simples e uma batata grande.", preco_de: 7400, preco_por: 5900, ativo: true },
];
