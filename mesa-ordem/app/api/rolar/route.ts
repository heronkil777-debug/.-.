import { inserir, buscarUm, apagar } from "@/lib/servidor/supa";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";
import {
  PERICIAS,
  prepararTeste,
  rolarLivre,
  rolarTeste,
  nomeDeGrau,
  type FichaBase,
} from "@/lib/regras";
import type { Personagem, Rolagem } from "@/lib/tipos";

/** Roda os dados no servidor — assim todo mundo vê a mesma rolagem no histórico. */
export async function POST(req: Request) {
  const papel = await lerPapel();
  if (!papel) return Response.json({ erro: "Entre com o seu código." }, { status: 401 });
  const campanha = await campanhaDaMesa();
  if (!campanha) return Response.json({ erro: "Mesa sem campanha." }, { status: 500 });

  const corpo = (await req.json()) as {
    tipo?: "pericia" | "livre";
    personagem?: string;
    pericia?: string;
    atributo?: string;
    grau?: number;
    notacao?: string;
    rotulo?: string;
  };

  const mesa = papel.tipo === "mestre";
  const idPersonagem =
    mesa ? corpo.personagem : papel.tipo === "jogador" ? papel.personagem : null;
  const ficha = idPersonagem
    ? await buscarUm<Personagem>(`personagem?select=*&id=eq.${idPersonagem}`)
    : null;

  let total = 0;
  let rotulo = corpo.rotulo ?? "Rolagem";
  let detalhe = "";
  let tipo = "livre";

  if (corpo.tipo === "pericia") {
    if (!ficha) return Response.json({ erro: "Escolha a ficha." }, { status: 400 });
    const nomePericia = String(corpo.pericia ?? "");
    // o grau é o que está gravado na ficha; o navegador não manda o bônus
    const treinada = nomePericia
      ? await buscarUm<{ grau: number }>(
          `pericia?select=grau&personagem_id=eq.${ficha.id}&nome=eq.${encodeURIComponent(nomePericia)}&limit=1`,
        )
      : null;
    const grau = Math.max(0, Math.min(3, Number(treinada?.grau ?? corpo.grau ?? 0)));
    const info = PERICIAS.find((x) => x.nome === nomePericia);
    if (info?.somenteTreinada && grau === 0) {
      return Response.json(
        { erro: `${nomePericia} só pode ser tentada por quem tem treino.` },
        { status: 400 },
      );
    }
    const teste = prepararTeste(
      ficha as unknown as FichaBase,
      nomePericia,
      grau,
      corpo.atributo as never,
    );
    const r = rolarTeste(teste);
    total = r.total;
    tipo = "pericia";
    rotulo = `${ficha.nome} · ${teste.pericia}`;
    detalhe = `${r.resultados.join(" · ")} → vale ${r.escolhido}${r.bonusTreino ? ` +${r.bonusTreino} (${nomeDeGrau(grau)})` : ""} = ${r.total}`;
  } else {
    const r = rolarLivre(String(corpo.notacao ?? "1d20"));
    if (!r) return Response.json({ erro: "Notação inválida. Exemplo: 3d6, 8d6+2." }, { status: 400 });
    total = r.total;
    rotulo = `${corpo.rotulo || (mesa ? "Mestre" : ficha?.nome || "Jogador")} · ${r.notacao}`;
    detalhe = `${r.dados.join(" · ")}${r.modificador ? ` ${r.modificador > 0 ? "+" : ""}${r.modificador}` : ""} = ${r.total}`;
  }

  const linha = await inserir<Rolagem[]>("rolagem", {
    campanha_id: campanha.id,
    personagem_id: idPersonagem ?? null,
    quem: mesa ? "Mestre" : ficha?.nome ?? "Jogador",
    tipo,
    rotulo,
    detalhe,
    total,
  });

  return Response.json({ rolagem: linha?.[0] ?? null, total, detalhe, rotulo });
}

/** O mestre limpa o histórico da sessão. */
export async function DELETE() {
  const papel = await lerPapel();
  if (papel?.tipo !== "mestre") return Response.json({ erro: "Só o mestre." }, { status: 403 });
  const campanha = await campanhaDaMesa();
  if (!campanha) return Response.json({ erro: "Mesa sem campanha." }, { status: 500 });
  await apagar("rolagem", `campanha_id=eq.${campanha.id}`);
  return Response.json({ ok: true });
}
