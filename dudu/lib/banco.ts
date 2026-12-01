// Acesso ao banco. A chave abaixo é a publicável: só serve para ler o cardápio,
// ler a promoção e chamar as funções que o próprio banco valida (PIN ou regras).
// Nada de chave secreta no navegador — as funções security definer do Postgres
// é que decidem o que pode ser escrito.

const URL_BANCO = "https://xefgngdhjciuzfzqeomz.supabase.co";
const CHAVE =
  "sb_publishable_IUNuN4bckrlFCO7ls_RyVg_rgjZZ-FQ";

export type Item = {
  id: string;
  categoria: "lanche" | "porcao" | "bebida";
  nome: string;
  descricao: string;
  preco: number;
  foto: string | null;
  destaque: boolean;
  ativo: boolean;
  ordem: number;
};

export type Promo = {
  dia: number;
  titulo: string;
  descricao: string;
  preco_de: number | null;
  preco_por: number | null;
  ativo: boolean;
  atualizado_em?: string;
};

export type FaseFesta = {
  id: number;
  titulo: string;
  descricao: string;
  preco_de: number | null;
  preco_por: number | null;
  de_dias: number;
  ate_dias: number;
  ativo: boolean;
  ordem: number;
};

export type Pedido = {
  id: string;
  codigo: string;
  nome: string;
  telefone: string;
  tipo: "retirada" | "entrega";
  endereco: string | null;
  obs: string | null;
  itens: { id: string; nome: string; qtd: number; preco: number; categoria?: string }[];
  total: number;
  selos_antes: number;
  selos_depois: number;
  brinde: boolean;
  status: "novo" | "preparo" | "saiu" | "entregue" | "cancelado";
  criado_em: string;
};

async function rpc<T>(funcao: string, corpo: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch(`${URL_BANCO}/rest/v1/rpc/${funcao}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: CHAVE,
      Authorization: `Bearer ${CHAVE}`,
    },
    body: JSON.stringify(corpo),
    cache: "no-store",
  });
  const texto = await r.text();
  if (!r.ok) {
    let msg = "Não consegui falar com o sistema agora.";
    try {
      const j = JSON.parse(texto);
      if (typeof j?.message === "string") msg = j.message;
    } catch {}
    throw new Error(msg);
  }
  return (texto ? JSON.parse(texto) : null) as T;
}

export const banco = {
  cardapio: () => rpc<Item[]>("listar_cardapio"),
  promos: () => rpc<Promo[]>("listar_promos"),

  criarPedido: (p: {
    nome: string;
    telefone: string;
    tipo: "retirada" | "entrega";
    endereco?: string | null;
    obs?: string | null;
    itens: unknown[];
    total: number;
  }) =>
    rpc<{
      codigo: string;
      selos_antes: number;
      selos_depois: number;
      brinde: boolean;
      selos_para_brinde: number;
    }>("criar_pedido", {
      p_nome: p.nome,
      p_telefone: p.telefone,
      p_tipo: p.tipo,
      p_endereco: p.endereco ?? null,
      p_obs: p.obs ?? null,
      p_itens: p.itens,
      p_total: p.total,
    }),

  selos: (telefone: string) =>
    rpc<{ selos: number; resgatados: number; nome: string }>("selos", {
      p_telefone: telefone,
    }),

  // painel (tudo exige o PIN, validado no banco)
  resumoPainel: (pin: string) =>
    rpc<{
      pedidos_hoje: number;
      faturamento_hoje: number;
      novos: number;
      clientes_fidelidade: number;
      brindes_dados: number;
    }>("resumo_painel", { p_pin: pin }),

  pedidos: (pin: string) => rpc<Pedido[]>("lista_pedidos", { p_pin: pin, p_limite: 40 }),
  festa: () => rpc<FaseFesta[]>("listar_festa"),

  salvarFesta: (pin: string, f: Omit<FaseFesta, "ordem">) =>
    rpc<boolean>("salvar_festa", {
      p_pin: pin,
      p_id: f.id || 0,
      p_titulo: f.titulo,
      p_descricao: f.descricao,
      p_preco_de: f.preco_de,
      p_preco_por: f.preco_por,
      p_de_dias: f.de_dias,
      p_ate_dias: f.ate_dias,
      p_ativo: f.ativo,
    }),

  fidelidade: (pin: string) =>
    rpc<{ telefone: string; nome: string; selos: number; resgatados: number }[]>(
      "lista_fidelidade",
      { p_pin: pin }
    ),

  salvarPromo: (pin: string, p: Promo) =>
    rpc<boolean>("salvar_promo", {
      p_pin: pin,
      p_dia: p.dia,
      p_titulo: p.titulo,
      p_descricao: p.descricao,
      p_preco_de: p.preco_de,
      p_preco_por: p.preco_por,
      p_ativo: p.ativo,
    }),

  // pedido que chegou pelo zap: o Du soma o selo na mão
  darSelo: (pin: string, telefone: string, nome: string, qtd: number, definir = false) =>
    rpc<{ selos: number; nome: string; brinde_liberado: boolean }>("dar_selo", {
      p_pin: pin,
      p_telefone: telefone,
      p_nome: nome,
      p_qtd: qtd,
      p_definir: definir,
    }),

  resgatarBrinde: (pin: string, telefone: string) =>
    rpc<{ selos: number }>("resgatar_brinde", { p_pin: pin, p_telefone: telefone }),

  trocarStatus: (pin: string, id: string, status: string) =>
    rpc<boolean>("mudar_status", { p_pin: pin, p_id: id, p_status: status }),

  trocarPin: (pin: string, novo: string) =>
    rpc<boolean>("trocar_pin", { p_pin: pin, p_novo: novo }),
};
