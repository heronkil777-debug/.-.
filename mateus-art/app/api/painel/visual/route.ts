import { NextResponse } from "next/server";
import { COOKIE_VISUAL, ehVisual, podeVerVisual } from "@/lib/servidor/visual";

/* Troca o visual do site. Só entra quem tem a senha do painel (ou a chave na
   URL). O visitante comum nunca chama isto — o botão só aparece para o Mateus. */

export async function POST(req: Request) {
  let corpo: { visual?: unknown; chave?: unknown } = {};
  try {
    corpo = await req.json();
  } catch {
    return NextResponse.json({ erro: "pedido inválido" }, { status: 400 });
  }

  if (!(await podeVerVisual(typeof corpo.chave === "string" ? corpo.chave : null))) {
    return NextResponse.json({ erro: "sem permissão" }, { status: 401 });
  }

  if (!ehVisual(corpo.visual)) {
    return NextResponse.json({ erro: "visual desconhecido" }, { status: 400 });
  }

  const resposta = NextResponse.json({ visual: corpo.visual });
  resposta.cookies.set(COOKIE_VISUAL, corpo.visual, {
    httpOnly: false, // o JS do seletor lê para mostrar qual está ativo
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    secure: process.env.NODE_ENV === "production",
  });
  return resposta;
}
