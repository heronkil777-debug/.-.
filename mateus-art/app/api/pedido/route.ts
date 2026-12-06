import { configurado, inserir, buscarUm } from "@/lib/servidor/supa";

/**
 * O cliente termina a montagem e manda o pedido. Guardamos como registro (o
 * Mateus vê em "Pedidos" no painel) — mas o pedido NUNCA depende disso para
 * funcionar: a mensagem pronta é gerada no navegador e a conversa é no
 * Discord/TikTok. Se o banco estiver fora, o cliente não perde nada.
 */
export async function POST(req: Request) {
  const corpo = (await req.json().catch(() => ({}))) as {
    pacote?: string | null;
    escolhidos?: string[];
    total?: number;
    mensagem?: string;
  };

  const mensagem = String(corpo.mensagem ?? "").slice(0, 4000);
  if (!mensagem) return Response.json({ erro: "Pedido vazio." }, { status: 400 });

  if (!configurado) {
    // sem banco: o site continua funcionando, só não guarda o registro
    return Response.json({ ok: true, guardado: false });
  }

  try {
    // um "pedido" só é salvo quando o site já foi configurado uma vez
    const temTabela = await buscarUm<{ id: number }>("site_pedido?select=id&limit=1");
    void temTabela;
    await inserir("site_pedido", {
      pacote: corpo.pacote ?? null,
      escolhidos: Array.isArray(corpo.escolhidos) ? corpo.escolhidos : [],
      total: Number(corpo.total ?? 0) || 0,
      mensagem,
    });
    return Response.json({ ok: true, guardado: true });
  } catch {
    return Response.json({ ok: true, guardado: false });
  }
}
