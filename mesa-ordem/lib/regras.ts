/* Regras de Ordem Paranormal RPG (Livro de Regras, 1ª edição).

   Este arquivo é a única fonte de verdade das contas. Nada de conta espalhada
   pela tela: se uma fórmula estiver errada, está errada aqui e em um lugar só.

   Fórmulas conferidas no livro:
   - PV = PV inicial (já inclui Vigor) + (NEX÷5 − 1) × (ganho por NEX + Vigor)
   - PE = PE inicial (já inclui Presença) + (NEX÷5 − 1) × (ganho por NEX + Presença)
   - Sanidade = SAN inicial + (NEX÷5 − 1) × ganho de SAN
   - Defesa = 10 + Agilidade + bônus de proteção
   - Limite de PE por turno = NEX ÷ 5, arredondado para cima
   - Teste: 1d20 por ponto do atributo, fica o MAIOR; atributo 0 rola 2d20 e
     fica o MENOR; atributo negativo rola 2 + |atributo| dados e fica o menor.
   - Treinamento: +5 treinado, +10 veterano, +15 expert.
*/

export type Classe = "combatente" | "especialista" | "ocultista";

export type Atributo = "agilidade" | "forca" | "intelecto" | "presenca" | "vigor";

export const ATRIBUTOS: { chave: Atributo; nome: string; curto: string; faz: string }[] = [
  { chave: "agilidade", nome: "Agilidade", curto: "AGI", faz: "esquivar, atirar, correr, esconder" },
  { chave: "forca", nome: "Força", curto: "FOR", faz: "bater, empurrar, levantar, aguentar peso" },
  { chave: "intelecto", nome: "Intelecto", curto: "INT", faz: "investigar, lembrar, entender o paranormal" },
  { chave: "presenca", nome: "Presença", curto: "PRE", faz: "convencer, intimidar, perceber, resistir" },
  { chave: "vigor", nome: "Vigor", curto: "VIG", faz: "aguentar ferimento, fôlego, fortitude" },
];

type Molde = {
  nome: string;
  resumo: string;
  pvInicial: number; // soma o Vigor
  pvPorNex: number; // soma o Vigor
  peInicial: number; // soma a Presença
  pePorNex: number; // soma a Presença
  sanInicial: number;
  sanPorNex: number;
  pericias: string;
};

export const CLASSES: Record<Classe, Molde> = {
  combatente: {
    nome: "Combatente",
    resumo: "Aguenta pancada e devolve. Vida alta, esforço baixo.",
    pvInicial: 20,
    pvPorNex: 4,
    peInicial: 2,
    pePorNex: 2,
    sanInicial: 12,
    sanPorNex: 3,
    pericias: "Luta ou Pontaria, Fortitude ou Reflexos, + 3 + Intelecto à escolha",
  },
  especialista: {
    nome: "Especialista",
    resumo: "Faz um pouco de tudo e treina mais perícias que os outros.",
    pvInicial: 16,
    pvPorNex: 3,
    peInicial: 3,
    pePorNex: 3,
    sanInicial: 16,
    sanPorNex: 4,
    pericias: "7 + Intelecto perícias à escolha",
  },
  ocultista: {
    nome: "Ocultista",
    resumo: "Frágil de corpo, forte no Outro Lado. Rituais e muito esforço.",
    pvInicial: 12,
    pvPorNex: 2,
    peInicial: 4,
    pePorNex: 4,
    sanInicial: 20,
    sanPorNex: 5,
    pericias: "Ocultismo, Vontade, + 3 + Intelecto à escolha",
  },
};

// a ficha vai de 5% a 99% (100% é o fim da trilha, não um patamar de jogo)
export const NEX_VALORES = [...Array.from({ length: 19 }, (_, i) => (i + 1) * 5), 99];

/**
 * Quantos aumentos de NEX o agente já teve (NEX 5% = 0).
 * Os 20 patamares vão de 5% a 99%: 5,10,…,95,99. O 99% é o 20º e último,
 * por isso é ele — e não o 100% — que chega a 19 aumentos.
 */
export function ganhosDeNex(nex: number): number {
  let passo: number;
  if (nex >= 99) passo = 20;
  else passo = Math.min(19, Math.max(1, Math.ceil(nex / 5)));
  return passo - 1;
}

export function limiteDePe(nex: number): number {
  return Math.max(1, Math.ceil(Math.max(5, Math.min(99, nex)) / 5));
}

export type Reacao = "nenhuma" | "bloqueio" | "esquiva" | "contra-ataque";

export type Derivados = {
  pvMax: number;
  peMax: number;
  sanMax: number;
  defesa: number;
  limitePe: number;
  nex: number;
  ganhos: number;
};

export type FichaBase = {
  classe: Classe;
  nex: number;
  agilidade: number;
  forca: number;
  intelecto: number;
  presenca: number;
  vigor: number;
  pvBonus?: number;
  peBonus?: number;
  sanBonus?: number;
  defesaBonus?: number;
  trilhaPv?: number;
  trilhaPe?: number;
  trilhaSan?: number;
  /** a ficha guarda no banco com este nome; aceitar os dois evita "bônus que não soma" */
  pv_bonus?: number;
  pe_bonus?: number;
  san_bonus?: number;
  defesa_bonus?: number;
  trilha_pv?: number;
  trilha_pe?: number;
  trilha_san?: number;
};

export function derivados(f: FichaBase): Derivados {
  const m = CLASSES[f.classe];
  const ganhos = ganhosDeNex(f.nex);
  const vigor = Math.max(0, f.vigor);
  const presenca = Math.max(0, f.presenca);

  /* o extra pode chegar como pvBonus (motor) ou pv_bonus (linha do banco) */
  const extra = (a?: number, b?: number) => Number(a ?? b ?? 0) || 0;

  const pvMax =
    m.pvInicial + vigor + ganhos * (m.pvPorNex + vigor) +
    extra(f.pvBonus, f.pv_bonus) + extra(f.trilhaPv, f.trilha_pv);
  const peMax =
    m.peInicial + presenca + ganhos * (m.pePorNex + presenca) +
    extra(f.peBonus, f.pe_bonus) + extra(f.trilhaPe, f.trilha_pe);
  const sanMax =
    m.sanInicial + ganhos * m.sanPorNex + extra(f.sanBonus, f.san_bonus) + extra(f.trilhaSan, f.trilha_san);
  const defesa = 10 + Math.max(0, f.agilidade) + extra(f.defesaBonus, f.defesa_bonus);

  return {
    pvMax: Math.max(1, pvMax),
    peMax: Math.max(0, peMax),
    sanMax: Math.max(0, sanMax),
    defesa,
    limitePe: limiteDePe(f.nex),
    nex: f.nex,
    ganhos,
  };
}

/* ---------- progressão por NEX ---------- */

export type Marco = { nex: number; rotulo: string; nota?: string };

const P = (nex: number, rotulo: string, nota?: string): Marco => ({ nex, rotulo, nota });

/** Tabela de progressão. Confira contra o seu livro: cada linha é editável na ficha. */
export const PROGRESSAO: Record<Classe, Marco[]> = {
  combatente: [
    P(5, "Ataque Especial", "2 PE por +5 no ataque ou no dano"),
    P(10, "Habilidade de Trilha"),
    P(15, "Poder de Combatente"),
    P(20, "Aumento de Atributo"),
    P(25, "Ataque Especial melhorado", "3 PE por +10"),
    P(30, "Poder de Combatente"),
    P(35, "Grau de Treinamento"),
    P(40, "Habilidade de Trilha"),
    P(45, "Poder de Combatente"),
    P(50, "Aumento de Atributo + Versatilidade"),
    P(55, "Ataque Especial melhorado", "4 PE por +15"),
    P(60, "Poder de Combatente"),
    P(65, "Habilidade de Trilha"),
    P(70, "Grau de Treinamento"),
    P(75, "Poder de Combatente"),
    P(80, "Aumento de Atributo"),
    P(85, "Ataque Especial melhorado", "5 PE por +20"),
    P(90, "Poder de Combatente"),
    P(95, "Aumento de Atributo"),
    P(99, "Habilidade de Trilha"),
  ],
  especialista: [
    P(5, "Eclético e Perito"),
    P(10, "Habilidade de Trilha"),
    P(15, "Poder de Especialista"),
    P(20, "Aumento de Atributo"),
    P(25, "Perito melhorado", "3 PE, +1d8 no teste"),
    P(30, "Poder de Especialista"),
    P(35, "Grau de Treinamento"),
    P(40, "Habilidade de Trilha"),
    P(45, "Poder de Especialista"),
    P(50, "Aumento de Atributo + Versatilidade"),
    P(55, "Perito melhorado", "4 PE, +1d10 no teste"),
    P(60, "Poder de Especialista"),
    P(65, "Habilidade de Trilha"),
    P(70, "Grau de Treinamento"),
    P(75, "Poder de Especialista"),
    P(80, "Aumento de Atributo"),
    P(85, "Perito melhorado", "5 PE, +1d12 no teste"),
    P(90, "Poder de Especialista"),
    P(95, "Aumento de Atributo"),
    P(99, "Habilidade de Trilha"),
  ],
  ocultista: [
    P(5, "1º Círculo", "aprende rituais de 1º círculo"),
    P(10, "Habilidade de Trilha"),
    P(15, "Poder de Ocultista"),
    P(20, "Aumento de Atributo"),
    P(25, "2º Círculo"),
    P(30, "Poder de Ocultista"),
    P(35, "Grau de Treinamento"),
    P(40, "Habilidade de Trilha"),
    P(45, "Poder de Ocultista"),
    P(50, "Aumento de Atributo + Versatilidade"),
    P(55, "3º Círculo"),
    P(60, "Poder de Ocultista"),
    P(65, "Habilidade de Trilha"),
    P(70, "Grau de Treinamento"),
    P(75, "Poder de Ocultista"),
    P(80, "Aumento de Atributo"),
    P(85, "4º Círculo"),
    P(90, "Poder de Ocultista"),
    P(95, "Aumento de Atributo"),
    P(99, "Habilidade de Trilha"),
  ],
};

/** Marcos já alcançados até o NEX atual. */
export function marcosAte(classe: Classe, nex: number): Marco[] {
  return PROGRESSAO[classe].filter((m) => m.nex <= nex);
}

/** Marcos novos que este NEX acabou de abrir. */
export function marcosNovos(classe: Classe, nexAnterior: number, nexNovo: number): Marco[] {
  return PROGRESSAO[classe].filter((m) => m.nex > nexAnterior && m.nex <= nexNovo);
}

/* ---------- perícias ---------- */

export type PericiaInfo = {
  nome: string;
  atributo: Atributo;
  /** só quem é treinado pode tentar */
  somenteTreinada?: boolean;
  carga?: boolean;
};

export const PERICIAS: PericiaInfo[] = [
  { nome: "Acrobacia", atributo: "agilidade", carga: true },
  { nome: "Adestramento", atributo: "presenca", somenteTreinada: true },
  { nome: "Artes", atributo: "presenca", somenteTreinada: true },
  { nome: "Atletismo", atributo: "forca" },
  { nome: "Atualidades", atributo: "intelecto" },
  { nome: "Ciências", atributo: "intelecto", somenteTreinada: true },
  { nome: "Crime", atributo: "agilidade", somenteTreinada: true, carga: true },
  { nome: "Diplomacia", atributo: "presenca" },
  { nome: "Enganação", atributo: "presenca" },
  { nome: "Fortitude", atributo: "vigor" },
  { nome: "Furtividade", atributo: "agilidade", carga: true },
  { nome: "Iniciativa", atributo: "agilidade" },
  { nome: "Intimidação", atributo: "presenca" },
  { nome: "Intuição", atributo: "presenca" },
  { nome: "Investigação", atributo: "intelecto" },
  { nome: "Luta", atributo: "forca" },
  { nome: "Medicina", atributo: "intelecto", somenteTreinada: true },
  { nome: "Ocultismo", atributo: "intelecto", somenteTreinada: true },
  { nome: "Percepção", atributo: "presenca" },
  { nome: "Pilotagem", atributo: "agilidade", somenteTreinada: true },
  { nome: "Pontaria", atributo: "agilidade" },
  { nome: "Profissão", atributo: "intelecto", somenteTreinada: true },
  { nome: "Reflexos", atributo: "agilidade" },
  { nome: "Religião", atributo: "presenca", somenteTreinada: true },
  { nome: "Sobrevivência", atributo: "intelecto" },
  { nome: "Tática", atributo: "intelecto", somenteTreinada: true },
  { nome: "Tecnologia", atributo: "intelecto", somenteTreinada: true },
  { nome: "Vontade", atributo: "presenca" },
];

export const GRAUS = [
  { valor: 0, nome: "Leigo", bonus: 0 },
  { valor: 1, nome: "Treinado", bonus: 5 },
  { valor: 2, nome: "Veterano", bonus: 10 },
  { valor: 3, nome: "Expert", bonus: 15 },
];

/** Grau máximo permitido no NEX atual (o livro sobe em 35% e 70%). */
export function grauMaximo(nex: number): number {
  if (nex >= 70) return 3;
  if (nex >= 35) return 2;
  return 1;
}

export function bonusDeGrau(grau: number): number {
  return GRAUS[Math.max(0, Math.min(3, grau))]?.bonus ?? 0;
}

export function nomeDeGrau(grau: number): string {
  return GRAUS[Math.max(0, Math.min(3, grau))]?.nome ?? "Leigo";
}

/** Quantos d20 o atributo manda rolar, e se fica o melhor ou o pior. */
export function dadosDoAtributo(atributo: number): { dados: number; melhor: boolean } {
  if (atributo >= 1) return { dados: atributo, melhor: true };
  if (atributo === 0) return { dados: 2, melhor: false };
  return { dados: 2 + Math.abs(atributo), melhor: false };
}

export type TestePericia = {
  pericia: string;
  atributo: Atributo;
  valorDoAtributo: number;
  dados: number;
  melhor: boolean;
  bonusTreino: number;
  grau: number;
};

/**
 * Defesa em combate (Livro Básico, "Ações Especiais de Defesa").
 *
 * Antes do ataque ser rolado o alvo escolhe UMA reação de defesa — só uma por
 * rodada. Bloquear (Fortitude) não impede o acerto: reduz o dano, depois de
 * saber quanto doeu. Esquivar (Reflexos) soma na Defesa e pode fazer o golpe
 * errar. Contra-atacar (Luta) só serve se o golpe errar.
 *
 * Esta função devolve os números que o ataque vai usar.
 */
export function defesaComReacao(
  defesa: number,
  reacao: Reacao,
  bonusDaPericia: number,
): { defesa: number; reducao: number } {
  const bonus = Math.max(0, bonusDaPericia);
  return {
    defesa: reacao === "esquiva" ? defesa + bonus : defesa,
    reducao: reacao === "bloqueio" ? bonus : 0,
  };
}

/**
 * Bloqueio de um agente, como a mesa do Joaquim descreve:
 *   bloqueio = Fortitude (o treino) + natural + externos
 * "Natural" é 0 para quase todo mundo — só habilidade ou item dá. Sem treino
 * em Fortitude o bloqueio é 0, e aí bloquear não serve para nada.
 */
export function bloqueioDe(
  grauFortitude: number,
  natural = 0,
  externos = 0,
): { fortitude: number; natural: number; externos: number; total: number } {
  const fortitude = bonusDeGrau(Math.max(0, Math.min(3, grauFortitude)));
  const n = Number(natural) || 0;
  const e = Number(externos) || 0;
  return { fortitude, natural: n, externos: e, total: Math.max(0, fortitude + n + e) };
}

export const REACOES: { chave: Reacao; nome: string; pericia: string; oQueFaz: string }[] = [
  {
    chave: "nenhuma",
    nome: "Nenhuma",
    pericia: "",
    oQueFaz: "Defesa pura. Guarda a reação da rodada para outra coisa.",
  },
  {
    chave: "bloqueio",
    nome: "Bloquear",
    pericia: "Fortitude",
    oQueFaz:
      "O golpe acerta normalmente, mas o dano cai pelo seu bônus de Fortitude — inclusive a zero.",
  },
  {
    chave: "esquiva",
    nome: "Esquivar",
    pericia: "Reflexos",
    oQueFaz: "A Defesa sobe pelo bônus de Reflexos contra este ataque: pode errar de vez.",
  },
  {
    chave: "contra-ataque",
    nome: "Contra-atacar",
    pericia: "Luta",
    oQueFaz: "Nada na Defesa. Se o ataque errar, você bate de volta na hora.",
  },
];

export function prepararTeste(
  ficha: FichaBase,
  pericia: string,
  grau: number,
  atributoForcado?: Atributo,
): TestePericia {
  const info = PERICIAS.find((p) => p.nome === pericia);
  const atributo = atributoForcado ?? info?.atributo ?? "intelecto";
  const valor = ficha[atributo] as number;
  const { dados, melhor } = dadosDoAtributo(valor);
  return {
    pericia,
    atributo,
    valorDoAtributo: valor,
    dados,
    melhor,
    bonusTreino: bonusDeGrau(grau),
    grau,
  };
}

/* ---------- dado ---------- */

export function rolar(lados: number): number {
  return 1 + Math.floor(Math.random() * lados);
}

export type RolagemLivre = {
  notacao: string;
  dados: number[];
  lados: number;
  modificador: number;
  total: number;
  maior: number;
};

/** Rolagem livre: "3d6", "8d6+2", "1d20-1". */
export function rolarLivre(notacao: string): RolagemLivre | null {
  const texto = notacao.replace(/\s+/g, "").toLowerCase();
  const m = texto.match(/^(\d{1,3})d(\d{1,3})([+-]\d{1,3})?$/);
  if (!m) return null;
  const qtd = Math.min(100, Math.max(1, parseInt(m[1], 10)));
  const lados = Math.min(1000, Math.max(2, parseInt(m[2], 10)));
  const mod = m[3] ? parseInt(m[3], 10) : 0;
  const dados = Array.from({ length: qtd }, () => rolar(lados));
  const soma = dados.reduce((a, b) => a + b, 0);
  return {
    notacao: `${qtd}d${lados}${mod ? (mod > 0 ? `+${mod}` : mod) : ""}`,
    dados,
    lados,
    modificador: mod,
    total: soma + mod,
    maior: Math.max(...dados),
  };
}

export type ResultadoTeste = Omit<TestePericia, "dados"> & {
  /** quantos dados foram rolados */
  dados: number;
  /** o resultado de cada dado */
  resultados: number[];
  escolhido: number;
  total: number;
  critico: boolean;
  desastre: boolean;
};

/** Teste de perícia de verdade: rola, escolhe o melhor (ou o pior) e soma o treino. */
export function rolarTeste(t: TestePericia): ResultadoTeste {
  const resultados = Array.from({ length: t.dados }, () => rolar(20));
  const escolhido = t.melhor ? Math.max(...resultados) : Math.min(...resultados);
  return {
    ...t,
    resultados,
    escolhido,
    total: escolhido + t.bonusTreino,
    critico: escolhido === 20,
    desastre: escolhido === 1,
  };
}

export const DTS = [
  { valor: 5, nome: "muito fácil" },
  { valor: 10, nome: "fácil" },
  { valor: 15, nome: "média" },
  { valor: 20, nome: "difícil" },
  { valor: 25, nome: "muito difícil" },
  { valor: 30, nome: "quase impossível" },
];

/* ---------- texto de ajuda (o mestre lê no meio da sessão) ---------- */

export const AJUDA = {
  teste: [
    "O mestre diz a perícia e a DT.",
    "Rola-se 1d20 por ponto do atributo. Vale o MAIOR dado.",
    "Atributo 0: rola 2d20 e vale o MENOR.",
    "Soma o bônus de treino: +5 treinado, +10 veterano, +15 expert.",
    "Resultado igual ou maior que a DT = passou.",
  ],
  pe: [
    "PE é o esforço: paga poderes e rituais.",
    "O limite por turno é NEX ÷ 5 (1 PE em 5%, 7 em 35%, 20 em 99%).",
    "Mesmo no limite, sempre cabe uma habilidade no custo mínimo.",
  ],
  nex: [
    "NEX é o nível: começa em 5% e vai até 99%.",
    "Sobe 5% por missão concluída (quem decide é o mestre).",
    "PV, PE e Sanidade sobem junto — o site recalcula sozinho.",
  ],
};

/* ---------- trilhas ---------- */

/**
 * Trilhas do livro, por classe.
 *
 * O jogo pede a escolha no NEX 10%. A ficha guarda só o nome; o efeito da
 * trilha entra como bônus de PV/PE/SAN (campo editável "ajustes finos"), porque
 * o livro dá coisas diferentes em cada faixa e o mestre tem a última palavra.
 */
export type TrilhaInfo = {
  nome: string;
  classe: Classe;
  /** uma linha do que ela faz, para escolher sem abrir o livro */
  resumo: string;
  /** sugestão de ajuste nos totais (o mestre pode mudar na ficha) */
  bonus?: { pv?: number; pe?: number; san?: number };
};

export const TRILHAS: TrilhaInfo[] = [
  /* combatente */
  { nome: "Aniquilador", classe: "combatente", resumo: "Bate mais forte: dano extra e ataque que ignora parte da defesa.", bonus: { pv: 2 } },
  { nome: "Combatente de Choque", classe: "combatente", resumo: "Feito para a linha de frente: aguenta pancada e empurra o inimigo." },
  { nome: "Guerreiro Urbano", classe: "combatente", resumo: "Luta em corredor, escada e telhado sem perder o passo." },
  { nome: "Operações Especiais", classe: "combatente", resumo: "Treinamento militar: precisão, tática e resistência física." },
  { nome: "Tropa de Choque", classe: "combatente", resumo: "Escudo e porrete: protege quem está atrás e domina o espaço." },
  /* especialista */
  { nome: "Atirador de Elite", classe: "especialista", resumo: "Mira e respira: dano alto à distância, um tiro por vez." },
  { nome: "Infiltrador", classe: "especialista", resumo: "Entra e sai sem ser visto; ataca de onde ninguém espera." },
  { nome: "Médico de Campo", classe: "especialista", resumo: "Cura e estabiliza em combate. O grupo aguenta mais uma rodada." },
  { nome: "Negociador", classe: "especialista", resumo: "Resolve com palavra: convence, blefa e compra tempo." },
  { nome: "Técnico", classe: "especialista", resumo: "Máquinas, eletrônica e sabotagem: conserta e desliga o que precisa." },
  /* ocultista */
  { nome: "Conduíte", classe: "ocultista", resumo: "Canaliza o Outro Lado: mais energia para ritual, menos corpo." },
  { nome: "Flagelador", classe: "ocultista", resumo: "Paga o preço com o próprio corpo: mais esforço, menos vida.", bonus: { pe: 2, pv: -1 } },
  { nome: "Graduado", classe: "ocultista", resumo: "Estudo antes do ritual: mais rituais e mais sanidade para aguentar." },
  { nome: "Intuitivo", classe: "ocultista", resumo: "Sente antes de entender: reage rápido ao paranormal." },
  { nome: "Lâmina Paranormal", classe: "ocultista", resumo: "Mistura ritual e faca; entra no corpo a corpo sem medo.", bonus: { pv: 1 } },
];

export function trilhasDaClasse(classe: Classe): TrilhaInfo[] {
  return TRILHAS.filter((t) => t.classe === classe);
}

export function acharTrilha(nome: string): TrilhaInfo | undefined {
  const alvo = nome.trim().toLowerCase();
  return TRILHAS.find((t) => t.nome.toLowerCase() === alvo);
}

/** A trilha só pode ser escolhida a partir do NEX 10%. */
export const NEX_DA_TRILHA = 10;
