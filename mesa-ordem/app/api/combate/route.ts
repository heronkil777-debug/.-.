import { apagar, alterar, buscar, buscarUm, inserir } from "@/lib/servidor/supa";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";
import {
  derivados,
  rolar,
  rolarLivre,
  defesaComReacao,
  bloqueioDe,
  REACOES,
  bonusDeGrau,
  type Reacao,
} from "@/lib/regras";
import type { Combate, Participante, Personagem } from "@/lib/tipos";

/** Só o mestre mexe no rastreador de combate. */
async function exigirMestre() {
  const papel = await lerPapel();
  return papel?.tipo === "mestre";
}

export async function POST(req: Request) {
  if (!(await exigirMestre())) return Response.json({ erro: "Só o mestre." }, { status: 403 });
  const campanha = await campanhaDaMesa();
  if (!campanha) return Response.json({ erro: "Mesa sem campanha." }, { status: 500 });

  const corpo = (await req.json()) as { acao?: string } & Record<string, unknown>;
  const acao = String(corpo.acao ?? "");

  const atual = await buscarUm<Combate>(
    `combate?select=*&campanha_id=eq.${campanha.id}&ativo=eq.true&order=criado_em.desc&limit=1`,
  );

  /* começar um combate novo: puxa todo mundo da mesa com o PV da ficha */
  if (acao === "comecar") {
    if (atual) await alterar("combate", `id=eq.${atual.id}`, { ativo: false });
    const novo = await inserir<Combate[]>("combate", {
      campanha_id: campanha.id,
      ativo: true,
      rodada: 1,
      turno: 0,
    });
    const combate = novo?.[0];
    if (!combate) return Response.json({ erro: "Não consegui abrir o combate." }, { status: 500 });

    const personagens = await buscar<Personagem[]>(
      `personagem?select=*&campanha_id=eq.${campanha.id}&order=criado_em.asc`,
    );
    if (personagens.length) {
      const linhas = personagens.map((p, i) => {
        const d = derivados(p);
        return {
          combate_id: combate.id,
          nome: p.nome,
          personagem_id: p.id,
          pv: p.pv_atual ?? d.pvMax,
          pv_max: d.pvMax,
          defesa: d.defesa,
          iniciativa: 0,
          condicoes: "",
          inimigo: false,
          ordem: i,
        };
      });
      await inserir("combate_participante", linhas);
    }
    return Response.json({ ok: true, combate });
  }

  /* voltar para o combate que foi encerrado sem querer.
     A ordem, a rodada, a vida e as condições estão gravadas no banco: é só
     reacender a bandeira e apagar qualquer outro combate que tenha aberto no
     lugar. Sem isso, um toque errado em "encerrar" custava a ordem toda. */
  if (acao === "retomar") {
    const id = String(corpo.id ?? "");
    const alvo = id
      ? await buscarUm<Combate>(`combate?select=*&id=eq.${id}&campanha_id=eq.${campanha.id}`)
      : await buscarUm<Combate>(
          `combate?select=*&campanha_id=eq.${campanha.id}&order=criado_em.desc&limit=1`,
        );
    if (!alvo) return Response.json({ erro: "Não achei combate para retomar." }, { status: 404 });
    if (alvo.id !== atual?.id) {
      // se havia outro combate ativo, ele sai de cena (não se mistura duas ordens)
      if (atual) await alterar("combate", `id=eq.${atual.id}`, { ativo: false });
      await alterar("combate", `id=eq.${alvo.id}`, { ativo: true });
    }
    const reaceso = await buscarUm<Combate>(`combate?select=*&id=eq.${alvo.id}`);
    return Response.json({ ok: true, combate: reaceso ?? alvo });
  }

  if (!atual) return Response.json({ erro: "Nenhum combate em andamento." }, { status: 400 });

  if (acao === "incluir") {
    const p = (corpo.participante ?? {}) as Record<string, unknown>;
    const personagemId = p.personagem_id ? String(p.personagem_id) : null;
    const ficha = personagemId
      ? await buscarUm<Personagem>(`personagem?select=*&id=eq.${personagemId}`)
      : null;
    const d = ficha ? derivados(ficha) : null;
    const linha = await inserir<Participante[]>("combate_participante", {
      combate_id: atual.id,
      nome: String(p.nome ?? ficha?.nome ?? "Sem nome"),
      personagem_id: personagemId,
      pv: Number(p.pv ?? ficha?.pv_atual ?? d?.pvMax ?? 10),
      // se veio um PV de inimigo sem máximo, o máximo é o próprio PV (senão a barra nasce quebrada)
      pv_max: Number(p.pv_max ?? d?.pvMax ?? p.pv ?? 10),
      defesa: Number(p.defesa ?? d?.defesa ?? 10),
      iniciativa: Number(p.iniciativa ?? 0),
      condicoes: String(p.condicoes ?? ""),
      inimigo: Boolean(p.inimigo ?? !ficha),
      ordem: 0,
    });
    return Response.json({ ok: true, participante: linha?.[0] ?? null });
  }

  if (acao === "remover") {
    const id = String(corpo.id ?? "");
    if (!id) return Response.json({ erro: "Falta o id." }, { status: 400 });
    await apagar("combate_participante", `id=eq.${id}`);
    return Response.json({ ok: true });
  }

  /* tirar ou pôr vida no participante (e, se for jogador, gravar na ficha também) */
  if (acao === "atualizar") {
    if (corpo.id === "todos") {
      const limpar = await buscar<Participante[]>(
        `combate_participante?combate_id=eq.${atual.id}&select=*`,
      );
      if (corpo.condicoes !== undefined) {
        await alterar("combate_participante", `combate_id=eq.${atual.id}`, {
          condicoes: String(corpo.condicoes),
        });
      }
      return Response.json({ ok: true, participantes: limpar });
    }

    const id = String(corpo.id ?? "");
    if (!id) return Response.json({ erro: "Falta o id." }, { status: 400 });
    const p: Record<string, unknown> = {};
    for (const chave of ["pv", "pv_max", "defesa", "iniciativa", "condicoes", "nome"]) {
      if (corpo[chave] !== undefined) p[chave] = corpo[chave];
    }
    if (p.pv !== undefined) p.pv = Math.max(0, Number(p.pv));
    if (p.pv_max !== undefined) p.pv_max = Math.max(1, Number(p.pv_max));
    if (p.defesa !== undefined) p.defesa = Math.max(0, Number(p.defesa));

    /* o PV daqui volta para a ficha do jogador, então obedece ao limite da
       ficha: campo do rastreador aceitava 999 e a vida da ficha ia junto */
    const antes = await buscarUm<Participante>(`combate_participante?select=*&id=eq.${id}`);
    if (antes?.personagem_id) {
      const ficha = await buscarUm<Personagem>(`personagem?select=*&id=eq.${antes.personagem_id}`);
      if (ficha) {
        const d = derivados(ficha);
        if (p.pv !== undefined) p.pv = Math.min(d.pvMax, Number(p.pv));
        if (p.pv_max !== undefined) p.pv_max = Math.min(d.pvMax, Math.max(1, Number(p.pv_max)));
      }
    }

    const linhas = await alterar<Participante[]>("combate_participante", `id=eq.${id}`, p);
    const participante = linhas?.[0] ?? null;

    const dono = (linhas?.[0] ?? null) as unknown as { personagem_id?: string | null } | null;
    const pvNovo = (linhas?.[0] ?? null) as unknown as { pv?: number } | null;
    if (dono?.personagem_id && pvNovo?.pv !== undefined) {
      await alterar("personagem", `id=eq.${dono.personagem_id}`, {
        pv_atual: pvNovo.pv,
        atualizado_em: new Date().toISOString(),
      });
    }
    return Response.json({ ok: true, participante });
  }

  /* ATACAR: o site rola o ataque e o dano, e aplica a reação de defesa do alvo.
     Antes disso, o "dano" era o mestre digitando PV na mão — então Bloqueio,
     Esquiva e Contra-ataque, que são ações de defesa do livro, não existiam. */
  if (acao === "atacar") {
    const alvoId = String(corpo.alvo ?? "");
    const alvo = alvoId
      ? await buscarUm<Participante>(`combate_participante?select=*&id=eq.${alvoId}`)
      : null;
    if (!alvo) return Response.json({ erro: "Escolha quem está sendo atacado." }, { status: 400 });

    /* quem ataca: o participante escolhido ou um ataque solto (arma da ameaça) */
    const atacanteId = corpo.atacante ? String(corpo.atacante) : "";
    const atacante = atacanteId
      ? await buscarUm<Participante>(`combate_participante?select=*&id=eq.${atacanteId}`)
      : null;

    /* bônus de ataque: o da ficha de quem ataca, ou o que o mestre digitou */
    let bonusAtaque = Number(corpo.bonusAtaque ?? 0) || 0;
    if (atacante?.personagem_id) {
      const ficha = await buscarUm<Personagem>(
        `personagem?select=*&id=eq.${atacante.personagem_id}`,
      );
      const pericia = String(corpo.periciaAtaque ?? "Luta");
      if (ficha) {
        const linha = await buscarUm<{ grau: number }>(
          `pericia?select=grau&personagem_id=eq.${ficha.id}&nome=eq.${encodeURIComponent(pericia)}&limit=1`,
        );
        const grau = Math.max(0, Math.min(3, Number(linha?.grau ?? 0)));
        const atributo = pericia === "Pontaria" ? "agilidade" : "forca";
        const valor = Number((ficha as unknown as Record<string, number>)[atributo] ?? 0);
        const dados = Math.max(1, valor);
        const melhor = valor > 0;
        const rolados = Array.from({ length: valor > 0 ? valor : 2 }, () => rolar(20));
        const d20 = melhor ? Math.max(...rolados) : Math.min(...rolados);
        bonusAtaque = d20 + bonusDeGrau(grau);
        corpo.roladosAtaque = rolados;
      }
    }

    const defesaBase = Number(alvo.defesa ?? 10) || 10;
    const reacao = (String(corpo.reacao ?? "nenhuma") as Reacao) || "nenhuma";
    const infoReacao = REACOES.find((r) => r.chave === reacao);
    /* o bônus da perícia da reação vem da ficha do alvo; sem ficha, é o que veio */
    let bonusReacao = Number(corpo.bonusReacao ?? 0) || 0;
    let totalBloqueio: number | null = null;
    if (alvo.personagem_id && infoReacao?.pericia) {
      const linha = await buscarUm<{ grau: number }>(
        `pericia?select=grau&personagem_id=eq.${alvo.personagem_id}&nome=eq.${encodeURIComponent(infoReacao.pericia)}&limit=1`,
      );
      const grau = Math.max(0, Math.min(3, Number(linha?.grau ?? 0)));
      bonusReacao = bonusDeGrau(grau);
      if (reacao === "bloqueio") {
        /* bloqueio não é só o treino: é Fortitude + natural + externos */
        const ficha = await buscarUm<Personagem>(
          `personagem?select=*&id=eq.${alvo.personagem_id}`,
        );
        const b = bloqueioDe(
          grau,
          Number((ficha as unknown as Record<string, number>)?.bloqueio_natural ?? 0) || 0,
          Number((ficha as unknown as Record<string, number>)?.bloqueio_bonus ?? 0) || 0,
        );
        bonusReacao = b.total;
        totalBloqueio = b.total;
      }
    }
    /* o livro só deixa bloquear/esquivar/contra-atacar quem tem a perícia
       treinada; sem isso a reação não soma nada e vira armadilha silenciosa */
    if (reacao !== "nenhuma" && alvo.personagem_id && infoReacao?.pericia) {
      const treino = await buscarUm<{ grau: number }>(
        `pericia?select=grau&personagem_id=eq.${alvo.personagem_id}&nome=eq.${encodeURIComponent(infoReacao.pericia)}&limit=1`,
      );
      if (!treino || Number(treino.grau) < 1) {
        const nome = alvo.nome;
        return Response.json(
          {
            erro: `${nome} não é treinada(o) em ${infoReacao.pericia}: ${infoReacao.nome} exige treino. Escolha outra reação ou nenhuma.`,
          },
          { status: 400 },
        );
      }
    }

    const defesaEfetiva = defesaComReacao(defesaBase, reacao, bonusReacao);
    /* uma reação de defesa por rodada: se já usou nesta mesma rodada, avisa
       (não trava — mesa com regra da casa tem que poder passar por cima) */
    let aviso: string | null = null;
    if (reacao !== "nenhuma" && Number(alvo.reacao_rodada ?? 0) === atual.rodada) {
      aviso = `${alvo.nome} já gastou a reação de defesa nesta rodada (${atual.rodada}). O livro dá uma só.`;
    }

    /* o ataque tem que passar da Defesa E do teste de Fortitude de quem
       bloqueia — é o que a mesa do Joaquim descreve: "bônus de fortitude,
       depois os bônus externos" */
    let rolagemFortitude: { dados: number[]; escolhido: number; total: number } | null = null;
    if (reacao === "bloqueio" && alvo.personagem_id) {
      const ficha = await buscarUm<Personagem>(`personagem?select=*&id=eq.${alvo.personagem_id}`);
      const vigor = Math.max(0, Number((ficha as unknown as Record<string, number>)?.vigor ?? 0));
      const qtd = vigor > 0 ? vigor : 2;
      const rolados = Array.from({ length: qtd }, () => rolar(20));
      const escolhido = vigor > 0 ? Math.max(...rolados) : Math.min(...rolados);
      rolagemFortitude = { dados: rolados, escolhido, total: escolhido + bonusReacao };
    }

    const passouDefesa = bonusAtaque >= defesaEfetiva.defesa;
    const acertou =
      passouDefesa && (!rolagemFortitude || bonusAtaque >= rolagemFortitude.total);
    /* o dano chega como notação ("2d6+3") ou já como número */
    const pedido = corpo.dano;
    const rolado = typeof pedido === "string" ? rolarLivre(pedido) : null;
    const danoBruto = acertou
      ? Math.max(0, rolado ? rolado.total : Number(pedido ?? 0) || 0)
      : 0;
    const reducao = acertou ? Math.min(danoBruto, defesaEfetiva.reducao) : 0;
    const danoFinal = Math.max(0, danoBruto - reducao);
    const pvAntes = Number(alvo.pv ?? 0);
    const pvDepois = Math.max(0, pvAntes - danoFinal);

    if (reacao !== "nenhuma") {
      await alterar("combate_participante", `id=eq.${alvo.id}`, { reacao_rodada: atual.rodada });
    }

    if (acertou && danoFinal > 0) {
      await alterar("combate_participante", `id=eq.${alvo.id}`, { pv: pvDepois });
      if (alvo.personagem_id) {
        await alterar("personagem", `id=eq.${alvo.personagem_id}`, {
          pv_atual: pvDepois,
          atualizado_em: new Date().toISOString(),
        });
      }
    }

    const partes: string[] = [];
    if (aviso) partes.push(`ATENÇÃO: ${aviso}`);
    partes.push(
      `${atacante?.nome ?? String(corpo.nomeAtacante ?? "Ameaça")} ataca ${alvo.nome}: ${bonusAtaque} contra Defesa ${defesaEfetiva.defesa}`,
    );
    if (reacao !== "nenhuma") {
      partes.push(
        `${infoReacao?.nome ?? reacao}${bonusReacao ? ` (+${bonusReacao} de ${infoReacao?.pericia})` : ""}`,
      );
    }
    if (rolagemFortitude) {
      partes.push(
        `Fortitude do alvo: ${rolagemFortitude.dados.join("·")} → ${rolagemFortitude.escolhido} + ${bonusReacao} = ${rolagemFortitude.total}`,
      );
    }
    if (!acertou) {
      partes.push(passouDefesa ? "o bloqueio segurou" : "errou");
      if (reacao === "contra-ataque") partes.push("— o alvo pode contra-atacar");
    } else {
      partes.push(
        `acertou: ${rolado ? `${rolado.notacao} (${rolado.dados.join("+")}${rolado.modificador ? (rolado.modificador > 0 ? `+${rolado.modificador}` : rolado.modificador) : ""}) = ${danoBruto}` : danoBruto} de dano`,
      );
      if (reducao > 0) partes.push(`bloqueio absorveu ${reducao} → ${danoFinal}`);
      partes.push(`PV ${pvAntes} → ${pvDepois}`);
    }

    const detalhe = partes.join(" · ");
    await inserir("rolagem", {
      campanha_id: campanha.id,
      personagem_id: alvo.personagem_id ?? null,
      quem: atacante?.nome ?? String(corpo.nomeAtacante ?? "Mestre"),
      tipo: "ataque",
      rotulo: `Ataque em ${alvo.nome}`,
      detalhe,
      total: danoFinal,
    });

    return Response.json({
      ok: true,
      acertou,
      dano: danoFinal,
      danoBruto,
      danoRolado: rolado ? `${rolado.dados.join("+")}${rolado.modificador ? (rolado.modificador > 0 ? `+${rolado.modificador}` : rolado.modificador) : ""}` : null,
      reducao,
      defesa: defesaEfetiva.defesa,
      ataque: bonusAtaque,
      rolagemFortitude,
      reacao,
      aviso,
      contraAtaque: !acertou && reacao === "contra-ataque",
      pvAntes,
      pvDepois,
      detalhe,
    });
  }

  if (acao === "rodada") {
    const passo = Number(corpo.passo ?? 1);
    const linhas = await alterar<Combate[]>("combate", `id=eq.${atual.id}`, {
      rodada: Math.max(1, atual.rodada + passo),
    });
    /* rodada nova = todo mundo recupera a reação de defesa */
    await alterar("combate_participante", `combate_id=eq.${atual.id}`, { reacao_rodada: 0 });
    return Response.json({ ok: true, combate: linhas?.[0] ?? atual });
  }

  if (acao === "encerrar") {
    const linhas = await alterar<Combate[]>("combate", `id=eq.${atual.id}`, { ativo: false });
    return Response.json({ ok: true, combate: linhas?.[0] ?? null });
  }

  return Response.json({ erro: "Ação desconhecida." }, { status: 400 });
}
