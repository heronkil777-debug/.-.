// Rota temporária de verificação: confirma se o banco responde com a chave
// publicável e qual forma de autenticação ele aceita. Removida após o teste.
import { NextResponse } from "next/server";

const URL_BANCO = "https://xefgngdhjciuzfzqeomz.supabase.co";
const CHAVE = "sb_publishable_IUNuN4bckrlFCO7ls_RyVg_rgjZZ-FQ";

async function tentar(headers: Record<string, string>) {
  try {
    const r = await fetch(`${URL_BANCO}/rest/v1/rpc/listar_cardapio`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: "{}",
    });
    const t = await r.text();
    return { status: r.status, amostra: t.slice(0, 120) };
  } catch (e) {
    return { status: 0, amostra: String(e).slice(0, 120) };
  }
}

export async function GET() {
  const soApikey = await tentar({ apikey: CHAVE });
  const comBearer = await tentar({ apikey: CHAVE, Authorization: `Bearer ${CHAVE}` });

  let promo = null;
  try {
    const r = await fetch(`${URL_BANCO}/rest/v1/rpc/listar_promos`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: CHAVE },
      body: "{}",
    });
    if (r.ok) promo = (await r.json()).map((p: { dia: number; titulo: string }) => `${p.dia}:${p.titulo}`);
  } catch {}

  return NextResponse.json({ soApikey, comBearer, promo, env: process.env.VERCEL_ENV ?? "local" });
}
