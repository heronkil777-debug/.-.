import { buscar, buscarUm, configurado } from "@/lib/servidor/supa";
import { gravarPapel } from "@/lib/acesso";

/** Entrar com o código do mestre ou com o link/código de um jogador. */
export async function POST(req: Request) {
  if (!configurado) return Response.json({ erro: "Banco não configurado." }, { status: 503 });

  let codigo = "";
  try {
    const corpo = (await req.json()) as { codigo?: string };
    codigo = (corpo.codigo ?? "").trim().replace(/\s+/g, "");
  } catch {
    return Response.json({ erro: "Código inválido." }, { status: 400 });
  }
  if (!codigo) return Response.json({ erro: "Escreva o código." }, { status: 400 });

  // aceita o link inteiro colado, tipo .../entrar?c=abc123
  const limpo = codigo.replace(/^.*[?&]c=/, "").replace(/^.*\/entrar\//, "").replace(/[^A-Za-z0-9-]/g, "");
  if (!limpo) return Response.json({ erro: "Código inválido." }, { status: 400 });
  const minusculo = limpo.toLowerCase();

  /* o código do mestre é MESTRE-XXXX-XXXX: aceita com hífen, sem hífen, em
     minúscula — quem digita de madrugada não tem que acertar a caixa */
  const semHifen = limpo.replace(/-/g, "").toUpperCase();

  let mesa = await buscarUm<{ id: string; codigo_mestre: string; codigo_convite: string }>(
    `campanha?select=id,codigo_mestre,codigo_convite&codigo_mestre=eq.${encodeURIComponent(limpo)}`,
  );
  if (!mesa) {
    // segunda tentativa: o mesmo código escrito de outro jeito (mestre sem hífen)
    const todas = await buscar<{ id: string; codigo_mestre: string; codigo_convite: string }[]>(
      "campanha?select=id,codigo_mestre,codigo_convite",
    );
    const achada = (todas ?? []).find(
      (c) => (c.codigo_mestre ?? "").replace(/-/g, "").toUpperCase() === semHifen,
    );
    if (achada) mesa = achada;
  }
  if (mesa) {
    await gravarPapel({ tipo: "mestre" });
    return Response.json({ ok: true, papel: "mestre", destino: "/m" });
  }

  // código de convite: pode ficar na mesa e criar a própria ficha
  const convite = await buscarUm<{ id: string }>(
    `campanha?select=id&codigo_convite=eq.${encodeURIComponent(minusculo)}`,
  );
  if (convite) {
    await gravarPapel({ tipo: "convidado" });
    return Response.json({ ok: true, papel: "convidado", destino: "/f/criar" });
  }

  const personagem = await buscarUm<{ id: string; nome: string }>(
    `personagem?select=id,nome&codigo=eq.${encodeURIComponent(minusculo)}`,
  );
  if (personagem) {
    await gravarPapel({ tipo: "jogador", personagem: personagem.id });
    return Response.json({ ok: true, papel: "jogador", destino: "/f" });
  }

  return Response.json({ erro: "Não achei esse código. Confira com o mestre." }, { status: 404 });
}
