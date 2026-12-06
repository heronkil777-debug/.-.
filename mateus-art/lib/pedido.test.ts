/* Teste da conta do pedido. Roda com: node --experimental-strip-types lib/pedido.test.ts */

// @ts-nocheck
import { calcularPedido, dinheiro, mensagemDoPedido, precoDigitado } from "./pedido.ts";

let falhas = 0;
function igual(nome: string, obtido: unknown, esperado: unknown) {
  const ok = JSON.stringify(obtido) === JSON.stringify(esperado);
  if (!ok) {
    falhas++;
    console.log(`FALHOU  ${nome}: veio ${JSON.stringify(obtido)}, devia ${JSON.stringify(esperado)}`);
  } else {
    console.log(`ok      ${nome}`);
  }
}

const P = { nome: "Pacote premium", preco: 120, inclui: ["Corpo inteiro", "Colorido completo"] };

/* ---- sem pacote ---- */
igual(
  "só um serviço: total = preço",
  calcularPedido(null, [{ nome: "Busto", preco: 40 }]).total,
  40,
);
igual(
  "dois serviços somam",
  calcularPedido(null, [
    { nome: "Busto", preco: 40 },
    { nome: "Cenário simples", preco: 25 },
  ]).total,
  65,
);
igual("lista vazia dá zero", calcularPedido(null, []).total, 0);
igual("nome vazio é ignorado", calcularPedido(null, [{ nome: "  ", preco: 40 }]).total, 0);

/* ---- com pacote ---- */
const soPacote = calcularPedido(P, []);
igual("pacote sozinho custa o preço do pacote", soPacote.total, 120);
igual("pacote sozinho não tem inclusos", soPacote.inclusos, []);

const comCoberto = calcularPedido(P, [
  { nome: "Corpo inteiro", preco: 90 },
  { nome: "Colorido completo", preco: 100 },
]);
igual("o que o pacote cobre NÃO é cobrado de novo", comCoberto.total, 120);
igual("e é listado como incluído", comCoberto.inclusos, ["Corpo inteiro", "Colorido completo"]);
igual("as linhas cobradas são só o pacote", comCoberto.linhas.length, 1);

const extraPorFora = calcularPedido(P, [
  { nome: "Corpo inteiro", preco: 90 },
  { nome: "Personagem extra", preco: 35 },
  { nome: "Cenário detalhado", preco: 60 },
]);
igual("extra fora do pacote soma em cima", extraPorFora.total, 215);
igual(
  "o extra que o pacote cobre continua listado, os de fora não",
  extraPorFora.inclusos,
  ["Corpo inteiro"],
);

igual(
  "incluso ignora maiúscula/minúscula e espaço",
  calcularPedido(P, [{ nome: "  corpo INTEIRO ", preco: 90 }]).total,
  120,
);

/* ---- entrada / restante ---- */
const c = calcularPedido(P, [{ nome: "Personagem extra", preco: 35 }]);
igual("total com extra", c.total, 155);
igual("entrada é metade", c.entrada, 77.5);
igual("restante é a outra metade", c.restante, 77.5);
igual("entrada + restante = total", c.entrada + c.restante, 155);

const impar = calcularPedido(null, [{ nome: "Ícone / rosto", preco: 25 }]);
igual("valor ímpar: entrada arredondada", impar.entrada, 12.5);
igual("valor ímpar: restante completa", impar.restante, 12.5);

/* ---- dinheiro ---- */
igual("milhar com ponto", dinheiro(1234), "R$ 1.234");
igual("centavos com vírgula", dinheiro(77.5), "R$ 77,50");
igual("zero", dinheiro(0), "R$ 0");
igual("negativo não vira negativo", dinheiro(-10), "R$ 0");

/* ---- mensagem ---- */
const msg = mensagemDoPedido({
  pacote: "Pacote premium",
  adicionais: ["Personagem extra", "Cenário detalhado"],
  inclusos: ["Corpo inteiro"],
  total: 215,
});
igual("mensagem começa com a saudação", msg.startsWith("Olá! Gostaria de solicitar uma comissão de arte."), true);
igual("mensagem cita o pacote", msg.includes("Pacote escolhido: Pacote premium."), true);
igual("mensagem lista adicionais", msg.includes("Adicionais: Personagem extra, Cenário detalhado."), true);
igual("mensagem avisa o que já está no pacote", msg.includes("Já incluídos no pacote: Corpo inteiro."), true);
igual("mensagem mostra o total", msg.includes("Valor total: R$ 215."), true);
igual(
  "mensagem termina com a frase de referência",
  msg.trim().endsWith("Gostaria de conversar sobre os detalhes da encomenda e enviar minhas referências."),
  true,
);
const semNada = mensagemDoPedido({ pacote: null, adicionais: [], inclusos: [], total: 0 });
igual("sem pacote escreve 'nenhum'", semNada.includes("Pacote escolhido: nenhum."), true);
igual("sem adicionais escreve 'nenhum'", semNada.includes("Adicionais: nenhum."), true);

/* ---- preço digitado no painel ---- */
igual("preço simples", precoDigitado("120"), 120);
igual("preço com R$", precoDigitado("R$ 130,00"), 130);
igual("preço com vírgula", precoDigitado("45,50"), 45.5);
igual("preço com milhar", precoDigitado("1.234,90"), 1234.9);
igual("lixo vira zero", precoDigitado("abc"), 0);
igual("vazio vira zero", precoDigitado(""), 0);

console.log("");
console.log(falhas === 0 ? "TUDO CERTO" : `${falhas} FALHA(S)`);
process.exit(falhas === 0 ? 0 : 1);
