import { apagar, alterar, buscar, buscarUm, inserir } from "@/lib/servidor/supa";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";
import { derivados } from "@/lib/regras";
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
    for (const chave of ["pv", "pv_max", "iniciativa", "condicoes", "nome"]) {
      if (corpo[chave] !== undefined) p[chave] = corpo[chave];
    }
    if (p.pv !== undefined) p.pv = Math.max(0, Number(p.pv));
    if (p.pv_max !== undefined) p.pv_max = Math.max(1, Number(p.pv_max));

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

  if (acao === "rodada") {
    const passo = Number(corpo.passo ?? 1);
    const linhas = await alterar<Combate[]>("combate", `id=eq.${atual.id}`, {
      rodada: Math.max(1, atual.rodada + passo),
    });
    return Response.json({ ok: true, combate: linhas?.[0] ?? atual });
  }

  if (acao === "encerrar") {
    const linhas = await alterar<Combate[]>("combate", `id=eq.${atual.id}`, { ativo: false });
    return Response.json({ ok: true, combate: linhas?.[0] ?? null });
  }

  return Response.json({ erro: "Ação desconhecida." }, { status: 400 });
}
