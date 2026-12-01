// Rota temporária de verificação. Removida depois do teste.
import { NextResponse } from "next/server";

const URL_BANCO = "https://xefgngdhjciuzfzqeomz.supabase.co";
const CHAVE = "sb_publishable_IUNuN4bckrlFCO7ls_RyVg_rgjZZ-FQ";
const CAB = { "Content-Type": "application/json", apikey: CHAVE };

export async function GET() {
  // 1. CORS: a origem do site é aceita pelo banco?
  let cors = "sem resposta";
  try {
    const r = await fetch(`${URL_BANCO}/rest/v1/rpc/listar_cardapio`, {
      method: "OPTIONS",
      headers: {
        ...CAB,
        Origin: "https://hamburguer-do-du.vercel.app",
        "Access-Control-Request-Method": "POST",
      },
    });
    cors = `${r.status} · ${r.headers.get("access-control-allow-origin") ?? "sem ACAO"}`;
  } catch (e) {
    cors = String(e).slice(0, 80);
  }

  // 2. Escrita de verdade pela função do banco (mesma que o celular chama).
  let pedido: unknown = null;
  let erro: string | null = null;
  try {
    const r = await fetch(`${URL_BANCO}/rest/v1/rpc/criar_pedido`, {
      method: "POST",
      headers: { ...CAB, Origin: "https://hamburguer-do-du.vercel.app" },
      body: JSON.stringify({
        p_nome: "Teste da Vercel",
        p_telefone: "(18) 99000-0001",
        p_tipo: "retirada",
        p_endereco: null,
        p_obs: "pedido de teste, apagar",
        p_itens: [
          { id: "du-duplo", nome: "Du Duplo", qtd: 10, preco: 3600, categoria: "lanche" },
        ],
        p_total: 36000,
      }),
    });
    const t = await r.text();
    if (r.ok) pedido = JSON.parse(t);
    else erro = `${r.status} ${t.slice(0, 160)}`;
  } catch (e) {
    erro = String(e).slice(0, 120);
  }

  return NextResponse.json({ cors, pedido, erro, env: process.env.VERCEL_ENV ?? "local" });
}
