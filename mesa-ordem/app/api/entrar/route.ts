import { buscarUm, configurado } from "@/lib/servidor/supa";
import { gravarPapel } from "@/lib/acesso";

/** Entrar com o código do mestre ou com o link/código de um jogador. */
export async function POST(req: Request) {
  if (!configurado) return Response.json({ erro: "Banco não configurado." }, { status: 503 });

  let codigo = "";
  try {
    const corpo = (await req.json()) as { codigo?: string };
    codigo = (corpo.codigo ?? "").trim().toLowerCase().replace(/\s+/g, "");
  } catch {
    return Response.json({ erro: "Código inválido." }, { status: 400 });
  }
  if (!codigo) return Response.json({ erro: "Escreva o código." }, { status: 400 });

  // aceita o link inteiro colado, tipo .../f/abc123
  const limpo = codigo.replace(/^.*\/f\//, "").replace(/[^a-z0-9-]/g, "");
  if (!limpo) return Response.json({ erro: "Código inválido." }, { status: 400 });

  const mesa = await buscarUm<{ id: string; codigo_mestre: string; codigo_convite: string }>(
    `campanha?select=id,codigo_mestre,codigo_convite&codigo_mestre=eq.${encodeURIComponent(limpo)}`,
  );
  if (mesa) {
    await gravarPapel({ tipo: "mestre" });
    return Response.json({ ok: true, papel: "mestre", destino: "/m" });
  }

  // código de convite: pode ficar na mesa e criar a própria ficha
  const convite = await buscarUm<{ id: string }>(
    `campanha?select=id&codigo_convite=eq.${encodeURIComponent(limpo)}`,
  );
  if (convite) {
    await gravarPapel({ tipo: "convidado" });
    return Response.json({ ok: true, papel: "convidado", destino: "/f/criar" });
  }

  const personagem = await buscarUm<{ id: string; nome: string }>(
    `personagem?select=id,nome&codigo=eq.${encodeURIComponent(limpo)}`,
  );
  if (personagem) {
    await gravarPapel({ tipo: "jogador", personagem: personagem.id });
    return Response.json({ ok: true, papel: "jogador", destino: "/f" });
  }

  return Response.json({ erro: "Não achei esse código. Confira com o mestre." }, { status: 404 });
}
