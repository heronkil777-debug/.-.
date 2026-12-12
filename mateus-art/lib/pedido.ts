/* A conta do pedido — sem React, sem banco, só números. É a parte que mais
   precisa estar certa, então roda em teste separado (lib/pedido.test.ts). */

export type ItemDoPedido = {
  /** id do serviço ou do pacote ("pacote:premium") */
  chave: string;
  tipo: "servico" | "pacote";
  nome: string;
  preco: number;
};

export type Resumo = {
  linhas: { chave: string; nome: string; preco: number; nota?: string }[];
  total: number;
  entrada: number;
  restante: number;
  /** serviços escolhidos que o pacote já cobre (não são cobrados) */
  inclusos: string[];
};

const reais = (n: number) => Math.max(0, Math.round(n * 100) / 100);

/**
 * Monta a conta.
 *
 * Regra central pedida pelo Mateus: se houver pacote escolhido, o que ele já
 * inclui NÃO pode ser cobrado de novo. Então:
 *   1. o pacote vira uma linha cobrada;
 *   2. os serviços/extras escolhidos que o pacote cobre entram só como
 *      informação ("incluído no pacote");
 *   3. o resto soma por fora.
 *
 * Sem pacote, é só a soma dos serviços escolhidos.
 */
export function calcularPedido(
  pacote: { nome: string; preco: number; inclui: string[] } | null,
  escolhidos: { nome: string; preco: number }[],
): Resumo {
  const linhas: Resumo["linhas"] = [];
  const inclusos: string[] = [];

  if (pacote) {
    linhas.push({ chave: "pacote", nome: pacote.nome, preco: reais(pacote.preco), nota: "pacote" });
  }

  const cobertos = new Set((pacote?.inclui ?? []).map((n) => n.trim().toLowerCase()));

  for (const item of escolhidos) {
    const nome = item.nome.trim();
    if (!nome) continue;
    if (cobertos.has(nome.toLowerCase())) {
      inclusos.push(nome); // já está pago dentro do pacote
      continue;
    }
    linhas.push({ chave: `s:${nome}`, nome, preco: reais(item.preco) });
  }

  const total = reais(linhas.reduce((soma, l) => soma + l.preco, 0));
  const entrada = reais(total / 2); // 50% para começar
  const restante = reais(total - entrada); // 50% na entrega

  return { linhas, total, entrada, restante, inclusos };
}

/** R$ 1.234,50 — sempre com centavos quando houver. */
export function dinheiro(valor: number): string {
  const n = reais(valor);
  const temCentavos = Math.abs(n - Math.round(n)) > 0.001;
  // o Intl usa espaço invisível (NBSP) depois do R$; normal para o texto
  // copiado e colado no Discord não sair estranho
  return n
    .toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: temCentavos ? 2 : 0,
      maximumFractionDigits: 2,
    })
    .replace(/\u00a0/g, " ");
}

/** A mensagem do pedido, no formato que o Mateus escreveu. */
export function mensagemDoPedido(opcoes: {
  pacote: string | null;
  adicionais: string[];
  inclusos: string[];
  total: number;
  cliente?: string;
}): string {
  const { pacote, adicionais, inclusos, total, cliente } = opcoes;
  const lista = adicionais.length ? adicionais.join(", ") : "nenhum";
  const cobertos = inclusos.length
    ? `\nJá incluídos no pacote: ${inclusos.join(", ")}.`
    : "";

  return [
    "Olá! Gostaria de solicitar uma comissão de arte.",
    "",
    ...(cliente?.trim() ? [`Meu nome: ${cliente.trim()}.`, ""] : []),
    `Pacote escolhido: ${pacote ?? "nenhum"}.`,
    "",
    `Adicionais: ${lista}.${cobertos}`,
    "",
    `Valor total: ${dinheiro(total)}.`,
    "",
    "Gostaria de conversar sobre os detalhes da encomenda e enviar minhas referências.",
  ].join("\n");
}

/** "R$ 120" -> 120; aceita "120,50" e "120.50". */
export function precoDigitado(texto: string): number {
  const limpo = texto.replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", ".");
  const n = Number(limpo);
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}
