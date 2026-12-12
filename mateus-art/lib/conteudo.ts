/* Conteúdo inicial do site — o que o Mateus mandou.
   Isto é só a "semente": assim que o painel salva, o banco manda e este
   arquivo deixa de ser usado. Ele existe para o site já nascer cheio. */

export type Servico = {
  id: string;
  categoria: string;
  nome: string;
  preco: number;
  descricao: string;
  imagem: string; // caminho no balde ("arte/<arquivo>") ou URL https
  ordem: number;
};

export type Pedido = {
  id: string;
  pacote: string;
  escolhidos: string[];
  total: number;
  mensagem: string;
  criadoEm: string;
};

export type Categoria = {
  id: string;
  nome: string;
  descricao: string;
  ordem: number;
};

export type Pacote = {
  id: string;
  nome: string;
  preco: number;
  resumo: string;
  itens: string[]; // o que está incluído, escrito para o cliente ler
  inclui: string[]; // nomes de serviços cujo valor JÁ está no pacote
  imagem: string;
  destaque: boolean;
  ordem: number;
};

export type Perfil = {
  nome: string;
  titulo: string;
  bio: string;
  estilo: string;
  discord: string;
  discordNome: string;
  tiktok: string;
  tiktokNome: string;
  email: string;
  foto: string;
  logo: string;
  /** cor principal do site: "claro" ou "escuro". Escolhido no painel. */
  tema: "claro" | "escuro";
  /** conjunto de fontes do site. Escolhido no painel. */
  fonte: Fonte;
  /** cor de destaque (preço, botão, seleção). Escolhida no painel. */
  paleta: Paleta;
};

/** Os conjuntos de fontes. "classica" é o que o site já usava. */
export type Fonte = "classica" | "elegante" | "moderna" | "impacto" | "geometrica";
export const FONTES: Fonte[] = ["classica", "elegante", "moderna", "impacto", "geometrica"];

/** As cores de destaque. "ferrugem" é a que o site já usava. */
export type Paleta = "ferrugem" | "vinho" | "floresta" | "oceano" | "grafite";
export const PALETAS: Paleta[] = ["ferrugem", "vinho", "floresta", "oceano", "grafite"];

/** Normaliza o que vem do banco/painel sem confiar no valor. */
export function fonteValida(v: unknown): Fonte {
  return FONTES.includes(v as Fonte) ? (v as Fonte) : "classica";
}

export function paletaValida(v: unknown): Paleta {
  return PALETAS.includes(v as Paleta) ? (v as Paleta) : "ferrugem";
}

export type Pagamento = {
  titular: string;
  chave: string;
  tipoChave: string;
  qr: string; // imagem do QR (caminho no balde ou URL)
  instrucoes: string;
  condicoes: string[]; // uma condição por linha
};

export type Galeria = {
  id: string;
  imagem: string;
  titulo: string;
  descricao: string;
  categoria: string;
  ordem: number;
};

export const PERFIL_INICIAL: Perfil = {
  nome: "Mateus",
  titulo: "Ilustrador de mangá e anime",
  bio: "Ilustrador digital há alguns anos, apaixonado por mangá e anime. Faço desde ícone de perfil até ilustração com cenário, sempre conversando com o cliente para chegar no resultado que ele imaginou.",
  estilo: "Estilo mangá/anime com traço limpo, sombras em camadas e cores saturadas na medida.",
  discord: "https://discord.com/users/mateusart44",
  discordNome: "@mateusart44",
  tiktok: "https://www.tiktok.com/@mateusart44",
  tiktokNome: "@mateusart44",
  email: "",
  foto: "",
  logo: "",
  tema: "claro",
  fonte: "classica",
  paleta: "ferrugem",
};

export const CATEGORIAS_INICIAIS: Categoria[] = [
  { id: "ilustracoes", nome: "Ilustrações", descricao: "Do ícone ao cenário completo.", ordem: 0 },
  { id: "estilos", nome: "Estilos de arte", descricao: "Quanto de acabamento a arte leva.", ordem: 1 },
  { id: "design", nome: "Design de personagens", descricao: "Criar do zero, roupa, expressões, folha.", ordem: 2 },
  { id: "adicionais", nome: "Adicionais", descricao: "Somam ao valor base do pedido.", ordem: 3 },
];

/** A tabela de preços que o Mateus mandou, palavra por palavra. */
export const SERVICOS_INICIAIS: Omit<Servico, "id" | "imagem" | "ordem">[] = [
  // Ilustrações
  { categoria: "ilustracoes", nome: "Ícone / rosto", preco: 25, descricao: "Retrato curto, pensado para foto de perfil." },
  { categoria: "ilustracoes", nome: "Busto", preco: 40, descricao: "Do peito para cima, com expressão trabalhada." },
  { categoria: "ilustracoes", nome: "Meio corpo", preco: 60, descricao: "Da cintura para cima, pose simples." },
  { categoria: "ilustracoes", nome: "Corpo inteiro", preco: 90, descricao: "Personagem completo, pose à escolha." },
  { categoria: "ilustracoes", nome: "Ilustração detalhada", preco: 130, descricao: "Corpo inteiro com pose elaborada e acabamento." },
  { categoria: "ilustracoes", nome: "Ilustração com cenário", preco: 180, descricao: "Personagem inserido em ambiente trabalhado." },
  // Estilos de arte
  { categoria: "estilos", nome: "Esboço", preco: 20, descricao: "Traço solto, para aprovar a ideia antes de finalizar." },
  { categoria: "estilos", nome: "Lineart", preco: 35, descricao: "Arte finalizada em traço, sem cor." },
  { categoria: "estilos", nome: "Preto e branco", preco: 50, descricao: "Traço com sombras em cinza, estilo página de mangá." },
  { categoria: "estilos", nome: "Colorido simples", preco: 70, descricao: "Cores chapadas, sombra leve." },
  { categoria: "estilos", nome: "Colorido completo", preco: 100, descricao: "Cores com sombra, luz e acabamento." },
  { categoria: "estilos", nome: "Pintura detalhada", preco: 140, descricao: "Pintura com textura, iluminação e detalhe fino." },
  // Design de personagens
  { categoria: "design", nome: "Design básico", preco: 60, descricao: "Personagem original com roupa simples." },
  { categoria: "design", nome: "Design completo", preco: 100, descricao: "Personagem original com roupa e detalhes." },
  { categoria: "design", nome: "Design de roupa", preco: 45, descricao: "Traje completo em cima de um personagem que já existe." },
  { categoria: "design", nome: "Expressões faciais", preco: 35, descricao: "Conjunto de expressões do mesmo rosto." },
  { categoria: "design", nome: "Folha de personagem", preco: 120, descricao: "Frente, costas, detalhes e variações no mesmo quadro." },
  { categoria: "design", nome: "Design de personagem original", preco: 150, descricao: "Criação do zero: rosto, corpo, roupa e identidade." },
  // Adicionais
  { categoria: "adicionais", nome: "Personagem extra", preco: 35, descricao: "Mais um personagem na mesma arte." },
  { categoria: "adicionais", nome: "Cenário simples", preco: 25, descricao: "Fundo com forma e cor, sem muitos detalhes." },
  { categoria: "adicionais", nome: "Cenário detalhado", preco: 60, descricao: "Ambiente trabalhado, com profundidade." },
  { categoria: "adicionais", nome: "Detalhes complexos", preco: 20, descricao: "Armadura, tecido trabalhado, efeitos." },
  { categoria: "adicionais", nome: "Acessórios extras", preco: 15, descricao: "Armas, joias, itens de cena." },
  { categoria: "adicionais", nome: "Alterações extras após aprovação", preco: 15, descricao: "Mudanças pedidas depois do esboço aprovado." },
];

export const PACOTES_INICIAIS: Omit<Pacote, "imagem">[] = [
  {
    id: "basico",
    nome: "Pacote básico",
    preco: 60,
    resumo: "Para quem quer uma arte limpa e rápida.",
    itens: ["1 personagem", "Meio corpo", "Lineart", "Coloração simples"],
    inclui: ["Meio corpo", "Lineart", "Colorido simples"],
    destaque: false,
    ordem: 0,
  },
  {
    id: "premium",
    nome: "Pacote premium",
    preco: 120,
    resumo: "O mais pedido: corpo inteiro com acabamento.",
    itens: [
      "1 personagem",
      "Corpo inteiro",
      "Arte colorida",
      "Sombras e detalhes",
      "Acabamento completo",
    ],
    inclui: ["Corpo inteiro", "Colorido completo"],
    destaque: true,
    ordem: 1,
  },
  {
    id: "completo",
    nome: "Pacote completo",
    preco: 200,
    resumo: "Folha de personagem pronta para jogar ou publicar.",
    itens: [
      "1 personagem original",
      "Corpo inteiro",
      "Design de roupa",
      "3 expressões faciais",
      "Paleta de cores",
      "Cenário simples",
      "Arte totalmente colorida",
      "Acabamento detalhado",
    ],
    inclui: [
      "Design de personagem original",
      "Design de roupa",
      "Expressões faciais",
      "Cenário simples",
      "Pintura detalhada",
    ],
    destaque: false,
    ordem: 2,
  },
];

export const PAGAMENTO_INICIAL: Pagamento = {
  titular: "Mateus (ilustrador)",
  chave: "troque-esta-chave-no-painel",
  tipoChave: "aleatória",
  qr: "",
  instrucoes:
    "Pague 50% para eu começar o esboço. Os outros 50% ficam para a entrega da arte final. Mande o comprovante pelo Discord junto com as referências.",
  condicoes: [
    "50% no início e 50% na entrega.",
    "Me explique a ideia e mande referências antes de começarmos.",
    "O prazo é combinado antes de eu começar.",
    "Não aceito mudanças que troquem completamente a proposta depois que o esboço já foi aprovado.",
    "Os valores podem subir conforme a complexidade do pedido.",
    "Esses preços são uma sugestão inicial, não uma avaliação fechada do meu trabalho — posso ajustar.",
  ],
};

/** Nenhuma arte de exemplo: a galeria começa vazia e o Mateus preenche no painel. */
/* As peças abaixo são ILUSTRAÇÕES DE EXEMPLO (geradas), não trabalhos do
   Mateus. Existem para a galeria não abrir vazia; ele troca pelo painel
   quando subir as artes de verdade. */
export const GALERIA_INICIAL: Omit<Galeria, "id">[] = [
  { imagem: "/amostra/arte.jpg", titulo: "Guardião da cidade", descricao: "Corpo inteiro, colorido completo, fundo urbano.", categoria: "Original", ordem: 0 },
  { imagem: "/amostra/avatar.jpg", titulo: "Retrato de mesa", descricao: "Busto com sombra suave, para uso em ficha e perfil.", categoria: "Fanart", ordem: 1 },
  { imagem: "/amostra/exemplo-design.jpg", titulo: "Estudo de design", descricao: "Folha de personagem com paleta e detalhes de roupa.", categoria: "Design de personagem", ordem: 2 },
  { imagem: "/amostra/exemplo-fanart.jpg", titulo: "Noturno urbano", descricao: "Meio corpo com fundo de cidade iluminada.", categoria: "Fanart", ordem: 3 },
  { imagem: "/amostra/exemplo-icone.jpg", titulo: "Ícone de perfil", descricao: "Rosto em close, pensado para foto de perfil.", categoria: "Ícone", ordem: 4 },
  { imagem: "/amostra/exemplo-cenario.jpg", titulo: "Escadaria ao entardecer", descricao: "Personagem em cenário trabalhado, com profundidade.", categoria: "Cenário", ordem: 5 },
  { imagem: "/amostra/exemplo-duo.jpg", titulo: "Dupla de campanha", descricao: "Dois personagens na mesma arte, poses complementares.", categoria: "Original", ordem: 6 },
];
