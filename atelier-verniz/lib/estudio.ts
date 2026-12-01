/**
 * Atelier Verniz — preços, prazos e serviços num lugar só.
 * Mexer aqui muda o site inteiro. Valores em reais, inteiros.
 */

export const casa = {
  nome: "Atelier Verniz",
  tipo: "estética automotiva de alto padrão",
  /** uma frase, para a capa */
  chamada:
    "Duas baias, um carro por dia. Polimento de correção, proteção cerâmica e restauração de interior em esportivos e SUVs de luxo.",
  anos: 12,
  baias: 2,
  carrosPorDia: 1,

  endereco: "Rua Chácara do Sol, 240",
  bairro: "Jardim Bela Vista",
  cidade: "Presidente Prudente",
  estado: "SP",
  telefone: "(18) 99654-3210",
  /** só dígitos com 55, para o wa.me */
  zap: "5518996543210",
  dias: "segunda a sexta",
  horario: "8h às 18h",
  sabado: "sábado com agendamento",
  estacionamento: "Estacionamento coberto dentro do galpão.",
} as const;

/* ------------------------------------------------------------------ */
/* Serviços                                                            */
/* ------------------------------------------------------------------ */

export type Servico = {
  id: string;
  numero: string;
  nome: string;
  /** preço inicial em reais */
  desde: number;
  /** prazo médio, em dias úteis */
  dias: string;
  /** quantas horas de bancada */
  horas: string;
  resumo: string;
  inclui: string[];
  antes: string;
  depois: string;
  legendaAntes: string;
  legendaDepois: string;
};

export const servicos: Servico[] = [
  {
    id: "polimento",
    numero: "01",
    nome: "Polimento de correção",
    desde: 1200,
    dias: "1 a 2 dias úteis",
    horas: "de 10 a 16 horas de bancada",
    resumo:
      "Tira o véu, o swirl e o holograma que a lavagem de concessionária deixou. O verniz volta a ser espelho, medido com medidor de camada antes e depois.",
    inclui: [
      "Descontaminação química e mecânica",
      "Medição da camada de verniz em 20 pontos",
      "Correção em 2 ou 3 etapas, conforme o verniz",
      "Polimento de faróis e cromados",
      "Selante de 6 meses incluso",
    ],
    antes: "/images/polimento-antes.jpg",
    depois: "/images/polimento-depois.jpg",
    legendaAntes: "Verniz com swirl e holograma, sob a régua de LED.",
    legendaDepois: "Mesmo painel, mesmo refletor, depois da correção.",
  },
  {
    id: "ceramica",
    numero: "02",
    nome: "Proteção cerâmica",
    desde: 2400,
    dias: "3 dias úteis",
    horas: "16 a 20 horas de bancada",
    resumo:
      "Depois do polimento, a pintura recebe uma camada de sílica que cura no carro. Água escorre, sujeira não gruda e a lavagem semanal fica três vezes mais rápida.",
    inclui: [
      "Polimento de correção incluso",
      "Preparação com álcool isopropílico",
      "2 camadas de coating cerâmico (9H)",
      "Aplicação em pintura, vidros e rodas",
      "Revisão de manutenção em 30 dias",
    ],
    antes: "/images/ceramica-antes.jpg",
    depois: "/images/ceramica-depois.jpg",
    legendaAntes: "Manchas de água seca e calcário na pintura.",
    legendaDepois: "Coating curado: a água forma gota e sai sozinha.",
  },
  {
    id: "interior",
    numero: "03",
    nome: "Restauração de interior",
    desde: 900,
    dias: "1 a 3 dias úteis",
    horas: "de 8 a 20 horas de bancada",
    resumo:
      "Couro higienizado, hidratado e tingido onde descascou. Plástico sem brilho de silicone, carpete extraído a seco e odor tratado na fonte, não mascarado.",
    inclui: [
      "Higienização profunda de couro e tecido",
      "Hidratação e proteção UV",
      "Tingimento pontual de couro descascado",
      "Extração de carpete e tapetes",
      "Tratamento de odor com ozônio",
    ],
    antes: "/images/interior-antes.jpg",
    depois: "/images/interior-depois.jpg",
    legendaAntes: "Couro seco, encardido e com brilho de gordura.",
    legendaDepois: "Mesmo banco: limpo, hidratado e com acabamento fosco.",
  },
];

/* ------------------------------------------------------------------ */
/* Processo — o que acontece com o carro do momento que chega           */
/* ------------------------------------------------------------------ */

export type Etapa = {
  hora: string;
  titulo: string;
  texto: string;
};

export const processo: Etapa[] = [
  {
    hora: "chegada · 8h",
    titulo: "Recebimento e laudo",
    texto:
      "O carro entra, é fotografado em 40 pontos e medido o verniz. Anoto riscos que já existiam e mando as fotos pra você no mesmo dia — ninguém recebe surpresa na entrega.",
  },
  {
    hora: "primeira hora",
    titulo: "Lavagem técnica",
    texto:
      "Pré-lavagem com espuma, dois baldes com luva de microfibra, secagem com ar filtrado. Nada de pano de chão, nada de lavadora de posto.",
  },
  {
    hora: "manhã e tarde",
    titulo: "Bancada",
    texto:
      "Descontaminação, correção ou desmontagem do interior, conforme o serviço. O carro fica dentro do galpão fechado, com a baia reservada só pra ele.",
  },
  {
    hora: "fim do dia",
    titulo: "Inspeção com luz",
    texto:
      "Painel por painel sob lâmpada de inspeção. O que não passou volta pra bancada no dia seguinte — por isso o prazo é em dias, não em horas.",
  },
  {
    hora: "entrega",
    titulo: "Revisão com você do lado",
    texto:
      "Você confere o carro comigo, com a luz ligada, e leva o laudo com as fotos do antes e do depois. Se algo não estiver como combinado, o carro não sai.",
  },
];

/* ------------------------------------------------------------------ */
/* Formulário                                                          */
/* ------------------------------------------------------------------ */

export const modelosSugeridos = [
  "Porsche", "BMW", "Mercedes-Benz", "Audi", "Land Rover",
  "Volvo", "Jaguar", "Lexus", "Outro",
];

export function precoBRL(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

export function linkZap(mensagem?: string): string {
  const base = `https://wa.me/${casa.zap}`;
  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base;
}

export function linkMapa(): string {
  const alvo = `${casa.endereco}, ${casa.bairro}, ${casa.cidade} - ${casa.estado}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(alvo)}`;
}
