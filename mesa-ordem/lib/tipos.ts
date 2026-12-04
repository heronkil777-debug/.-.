import type { Classe } from "./regras";

export type Personagem = {
  id: string;
  campanha_id: string;
  codigo: string;
  nome: string;
  jogador: string;
  classe: Classe;
  nex: number;
  agilidade: number;
  forca: number;
  intelecto: number;
  presenca: number;
  vigor: number;
  pv_atual: number | null;
  pe_atual: number | null;
  san_atual: number | null;
  pv_bonus: number;
  pe_bonus: number;
  san_bonus: number;
  defesa_bonus: number;
  bloqueio_natural: number;
  bloqueio_bonus: number;
  origem: string;
  trilha: string;
  /** ajuste da trilha (vale o que a ficha mostra: o livro muda por faixa de NEX) */
  trilha_pv: number;
  trilha_pe: number;
  trilha_san: number;
  nota: string;
  retrato: string | null;
  marcos: Record<string, string>;
  criado_em: string;
  atualizado_em: string;
};

export type Pericia = { personagem_id: string; nome: string; grau: number };

export type Item = {
  id: string;
  personagem_id: string;
  tipo: "arma" | "protecao" | "item" | string;
  nome: string;
  detalhe: string;
  qtd: number;
  ordem: number;
};

export type Poder = {
  id: string;
  personagem_id: string;
  tipo: "poder" | "ritual" | string;
  nome: string;
  circulo: number | null;
  custo: string;
  descricao: string;
  ordem: number;
};

export type Npc = {
  id: string;
  campanha_id: string;
  nome: string;
  nota: string;
  retrato: string | null;
  criado_em: string;
};

export type Ameaca = {
  id: string;
  campanha_id: string;
  nome: string;
  vd: string;
  pv: number;
  defesa: number;
  nota: string;
  retrato: string | null;
  criado_em: string;
};

export type Handout = {
  id: string;
  campanha_id: string;
  nome: string;
  nota: string;
  imagem: string;
  para_personagem: string | null;
  criado_em: string;
};

export type Mapa = {
  id: string;
  campanha_id: string;
  nome: string;
  imagem: string;
  colunas: number;
  linhas: number;
  metros: number;
  nota: string;
  criado_em: string;
};

export type Participante = {
  id: string;
  combate_id: string;
  nome: string;
  personagem_id: string | null;
  pv: number;
  pv_max: number;
  defesa: number;
  reacao_rodada: number;
  iniciativa: number;
  condicoes: string;
  inimigo: boolean;
  ordem: number;
};

export type Combate = {
  id: string;
  campanha_id: string;
  ativo: boolean;
  rodada: number;
  turno: number;
  criado_em: string;
};

export type Rolagem = {
  id: string;
  campanha_id: string;
  personagem_id: string | null;
  quem: string;
  tipo: string;
  rotulo: string;
  detalhe: string;
  total: number;
  criado_em: string;
};

export type Campanha = { id: string; nome: string; codigo_mestre: string };

/** Tudo que o site carrega de uma vez ao abrir a mesa. */
export type Acervo = {
  campanha: Campanha;
  personagens: Personagem[];
  pericias: Pericia[];
  itens: Item[];
  poderes: Poder[];
  npcs: Npc[];
  ameacas: Ameaca[];
  handouts: Handout[];
  mapas: Mapa[];
  combate: Combate | null;
  participantes: Participante[];
  /** resumo dos agentes da mesa (o jogador vê o grupo sem ver a ficha alheia) */
  equipe?: {
    id: string;
    nome: string;
    jogador: string;
    classe: string;
    nex: number;
    pv: number;
    pvMax: number;
    pe: number;
    peMax: number;
    san: number;
    sanMax: number;
  }[];
  /** qual mapa o mestre soltou para o grupo ver (null = nenhum) */
  mapaAtual?: string | null;
  /** o combate mais recente já encerrado (para o "retomar" do mestre) */
  ultimo?: { combate: Combate; participantes: Participante[] } | null;
  rolagens: Rolagem[];
};

export type Cofre = {
  personagem: Personagem;
  pericias: Pericia[];
  itens: Item[];
  poderes: Poder[];
};
