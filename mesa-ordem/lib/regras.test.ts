/* Teste do motor de regras. Roda com: node --experimental-strip-types lib/regras.test.ts
   (ou npx tsx). Não faz parte do site — é a prova de que as contas batem. */

// @ts-nocheck
import {
  derivados,
  ganhosDeNex,
  limiteDePe,
  dadosDoAtributo,
  bonusDeGrau,
  grauMaximo,
  rolarLivre,
  rolarTeste,
  prepararTeste,
  marcosNovos,
  TRILHAS,
  acharTrilha,
  trilhasDaClasse,
  defesaComReacao,
  bloqueioDe,
  REACOES,
} from "./regras.ts";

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

/* ---- NEX ---- */
igual("NEX 5% tem 0 ganhos", ganhosDeNex(5), 0);
igual("NEX 35% tem 6 ganhos", ganhosDeNex(35), 6);
igual("NEX 50% tem 9 ganhos", ganhosDeNex(50), 9);
igual("NEX 99% tem 19 ganhos", ganhosDeNex(99), 19);
igual("limite de PE em 5%", limiteDePe(5), 1);
igual("limite de PE em 10%", limiteDePe(10), 2);
igual("limite de PE em 30%", limiteDePe(30), 6);
igual("limite de PE em 35%", limiteDePe(35), 7);
igual("limite de PE em 99%", limiteDePe(99), 20);

/* ---- PV / PE / SAN ---- */
// Combatente, Vigor 2, NEX 5% → 22 PV
igual(
  "combatente VIG 2 NEX 5 → 22 PV",
  derivados({ classe: "combatente", nex: 5, agilidade: 1, forca: 1, intelecto: 1, presenca: 1, vigor: 2 }).pvMax,
  22,
);
// Combatente, Vigor 1, NEX 5% → 21 PV (tabela do livro)
igual(
  "combatente VIG 1 NEX 5 → 21 PV",
  derivados({ classe: "combatente", nex: 5, agilidade: 1, forca: 1, intelecto: 1, presenca: 1, vigor: 1 }).pvMax,
  21,
);
// Combatente, Vigor 1, NEX 50% → 66 PV (tabela)
igual(
  "combatente VIG 1 NEX 50 → 66 PV",
  derivados({ classe: "combatente", nex: 50, agilidade: 1, forca: 1, intelecto: 1, presenca: 1, vigor: 1 }).pvMax,
  66,
);
// Especialista, Vigor 1, NEX 20% → 29 PV
igual(
  "especialista VIG 1 NEX 20 → 29 PV",
  derivados({ classe: "especialista", nex: 20, agilidade: 1, forca: 1, intelecto: 1, presenca: 1, vigor: 1 }).pvMax,
  29,
);
// Ocultista, Vigor 1, NEX 50% → 40 PV
igual(
  "ocultista VIG 1 NEX 50 → 40 PV",
  derivados({ classe: "ocultista", nex: 50, agilidade: 1, forca: 1, intelecto: 1, presenca: 1, vigor: 1 }).pvMax,
  40,
);
// Combatente, Presença 1, NEX 5% → 3 PE
igual(
  "combatente PRE 1 NEX 5 → 3 PE",
  derivados({ classe: "combatente", nex: 5, agilidade: 1, forca: 1, intelecto: 1, presenca: 1, vigor: 1 }).peMax,
  3,
);
// Especialista, Vigor 1 + Presença 2, NEX 5% → 17 PV e 5 PE
const esp = derivados({ classe: "especialista", nex: 5, agilidade: 1, forca: 1, intelecto: 1, presenca: 2, vigor: 1 });
igual("especialista PRE 2 NEX 5 → 17 PV", esp.pvMax, 17);
igual("especialista PRE 2 NEX 5 → 5 PE", esp.peMax, 5);
igual("especialista NEX 5 → 16 SAN", esp.sanMax, 16);
// Ocultista NEX 40% → 20 + 7×5 = 55 SAN
igual(
  "ocultista NEX 40 → 55 SAN",
  derivados({ classe: "ocultista", nex: 40, agilidade: 1, forca: 1, intelecto: 1, presenca: 1, vigor: 1 }).sanMax,
  55,
);
// Defesa = 10 + AGI
igual(
  "defesa = 10 + AGI",
  derivados({ classe: "combatente", nex: 5, agilidade: 3, forca: 1, intelecto: 1, presenca: 1, vigor: 1 }).defesa,
  13,
);

/* ---- dados ---- */
igual("atributo 3 rola 3d20 melhor", dadosDoAtributo(3), { dados: 3, melhor: true });
igual("atributo 1 rola 1d20", dadosDoAtributo(1), { dados: 1, melhor: true });
igual("atributo 0 rola 2d20 pior", dadosDoAtributo(0), { dados: 2, melhor: false });
igual("atributo -1 rola 3d20 pior", dadosDoAtributo(-1), { dados: 3, melhor: false });

igual("treinado +5", bonusDeGrau(1), 5);
igual("veterano +10", bonusDeGrau(2), 10);
igual("expert +15", bonusDeGrau(3), 15);
igual("grau máx em 30% = treinado", grauMaximo(30), 1);
igual("grau máx em 35% = veterano", grauMaximo(35), 2);
igual("grau máx em 70% = expert", grauMaximo(70), 3);

/* ---- rolagem livre ---- */
igual("3d6 devolve 3 dados", rolarLivre("3d6")?.dados.length, 3);
igual("8d6 devolve 8 dados", rolarLivre("8d6")?.dados.length, 8);
igual("2d6+3 soma o modificador", (() => {
  const r = rolarLivre("2d6+3")!;
  return r.total === r.dados[0] + r.dados[1] + 3;
})(), true);
igual("notação inválida devolve null", rolarLivre("banana"), null);
igual("d20 fica na faixa", (() => {
  const r = rolarLivre("1d20")!;
  return r.total >= 1 && r.total <= 20;
})(), true);

/* ---- teste de perícia: 200 rolagens, o melhor tem que ser o maior ---- */
{
  const teste = prepararTeste(
    { classe: "combatente", nex: 5, agilidade: 1, forca: 3, intelecto: 1, presenca: 1, vigor: 1 },
    "Atletismo",
    1,
  );
  igual("teste de Força 3 rola 3d20", teste.dados, 3);
  let coerente = true;
  for (let i = 0; i < 200; i++) {
    const r = rolarTeste(teste);
    if (r.escolhido !== Math.max(...r.resultados)) coerente = false;
    if (r.total !== r.escolhido + 5) coerente = false;
  }
  igual("teste sempre pega o maior dado e soma +5", coerente, true);
}

{
  const teste = prepararTeste(
    { classe: "combatente", nex: 5, agilidade: 0, forca: 1, intelecto: 1, presenca: 1, vigor: 1 },
    "Reflexos",
    0,
  );
  let coerente = true;
  for (let i = 0; i < 200; i++) {
    const r = rolarTeste(teste);
    if (r.escolhido !== Math.min(...r.resultados)) coerente = false;
  }
  igual("atributo 0 pega o pior dado", coerente, true);
}

/* ---- marcos por NEX ---- */
igual("combatente 5→10 abre um marco", marcosNovos("combatente", 5, 10).length, 1);
igual("combatente 5→10 é habilidade de trilha", marcosNovos("combatente", 5, 10)[0].rotulo, "Habilidade de Trilha");
igual("ocultista 20→25 abre 2º círculo", marcosNovos("ocultista", 20, 25)[0].rotulo, "2º Círculo");
igual("nexalto não abre nada em 5→5", marcosNovos("combatente", 5, 5).length, 0);

/* ---- bônus e trilha somam no total ---- */
const base = { classe: "combatente" as const, nex: 10, agilidade: 1, forca: 2, intelecto: 1, presenca: 1, vigor: 2 };
const semNada = derivados(base);
igual(
  "bônus extra de PV entra no máximo",
  derivados({ ...base, pvBonus: 5 }).pvMax,
  semNada.pvMax + 5,
);
igual(
  "efeito da trilha entra no máximo de PE",
  derivados({ ...base, trilhaPe: 3 }).peMax,
  semNada.peMax + 3,
);
igual(
  "efeito da trilha entra no máximo de SAN",
  derivados({ ...base, trilhaSan: 2 }).sanMax,
  semNada.sanMax + 2,
);
igual("trilha negativa desconta", derivados({ ...base, trilhaPv: -1 }).pvMax, semNada.pvMax - 1);

/* a ficha manda o nome do banco (pv_bonus): precisa somar também, senão o
   campo "PV extra" existe na tela e não muda nada */
igual(
  "pv_bonus (nome do banco) soma no máximo",
  derivados({ ...base, pv_bonus: 4 }).pvMax,
  semNada.pvMax + 4,
);
igual(
  "trilha_pv (nome do banco) soma no máximo",
  derivados({ ...base, trilha_pv: 2 }).pvMax,
  semNada.pvMax + 2,
);
igual(
  "defesa_bonus (nome do banco) soma na defesa",
  derivados({ ...base, defesa_bonus: 3 }).defesa,
  semNada.defesa + 3,
);
igual(
  "PV extra + trilha somam juntos",
  derivados({ ...base, pv_bonus: 3, trilha_pv: 2 }).pvMax,
  semNada.pvMax + 5,
);

/* ---- trilhas ---- */
igual("combatente tem 5 trilhas", trilhasDaClasse("combatente").length, 5);
igual("ocultista tem 5 trilhas", trilhasDaClasse("ocultista").length, 5);
igual("toda trilha tem resumo", TRILHAS.every((t) => t.resumo.length > 10), true);
igual("achar trilha ignora caixa", acharTrilha("  ANIQUILADOR ")?.nome, "Aniquilador");

/* ---------------------------------------------------------------
   AÇÕES ESPECIAIS DE DEFESA
   O bloqueio do livro não é teste: é redução de dano.
   --------------------------------------------------------------- */
const defesaBase = derivados({
  classe: "combatente", nex: 15, agilidade: 2, forca: 3, intelecto: 1, presenca: 1, vigor: 2,
}).defesa; // 10 + 2 de agilidade, sem proteção

igual("defesa base do exemplo é 12", defesaBase, 12);

const bloqueando = defesaComReacao(defesaBase, "bloqueio", 5);
igual("bloqueio não muda a defesa", bloqueando.defesa, 12);
igual("bloqueio reduz o dano pelo bônus de Fortitude", bloqueando.reducao, 5);
igual("13 de dano bloqueando com +5 = 8", 13 - bloqueando.reducao, 8);
igual("8 de dano bloqueando com +10 = 0 (nunca negativo)", Math.max(0, 8 - defesaComReacao(defesaBase, "bloqueio", 10).reducao), 0);

const esquivando = defesaComReacao(defesaBase, "esquiva", 5);
igual("esquiva soma o bônus na defesa", esquivando.defesa, 17);
igual("esquiva não reduz dano", esquivando.reducao, 0);

igual("contra-ataque não muda defesa", defesaComReacao(defesaBase, "contra-ataque", 5).defesa, 12);
igual("contra-ataque não reduz dano", defesaComReacao(defesaBase, "contra-ataque", 5).reducao, 0);
igual("sem reação não muda nada", defesaComReacao(defesaBase, "nenhuma", 5).defesa, 12);
igual("bônus negativo não vira redução", defesaComReacao(defesaBase, "bloqueio", -3).reducao, 0);
igual("toda reação tem nome e explicação", REACOES.every((r) => r.nome && r.oQueFaz), true);
igual("três reações de defesa além de \"nenhuma\"", REACOES.length, 4);

/* ---- BLOQUEIO = Fortitude + natural + externos ---- */
igual("sem treino em Fortitude o bloqueio é 0", bloqueioDe(0).total, 0);
igual("bloqueio com Fortitude treinada", bloqueioDe(1).total, 5);
igual("bloqueio com Fortitude veterana", bloqueioDe(2).total, 10);
igual("bloqueio soma o natural", bloqueioDe(1, 2).total, 7);
igual("bloqueio soma os externos", bloqueioDe(1, 2, 3).total, 10);
igual("o total bate com a descrição da mesa (fortitude 5 + natural 0 + externos 0)", bloqueioDe(1, 0, 0).total, 5);
igual("bloqueio nunca fica negativo", bloqueioDe(0, -3, -9).total, 0);

console.log("");
console.log(falhas === 0 ? "TUDO CERTO" : `${falhas} FALHA(S)`);
process.exit(falhas === 0 ? 0 : 1);
