import { NextResponse } from "next/server";
import { COOKIE_VISUAL, ehVisual } from "@/lib/servidor/visual";

/* Atalho de comparação das duas versões, aberto a qualquer visitante:
   /visual/a e /visual/b gravam o cookie e devolvem a pessoa para onde
   estava. Serve para o Mateus olhar no próprio celular sem senha. */

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ v: string }> }) {
  const { v } = await params;

  /* volta para a página de onde veio, mas só se for do próprio site */
  let destino = "/";
  try {
    const origem = new URL(req.headers.get("referer") ?? "");
    if (origem.pathname.startsWith("/") && !origem.pathname.startsWith("/visual/")) {
      destino = origem.pathname + origem.search;
    }
  } catch {
    /* sem referência: vai para a home */
  }

  /* destino relativo + host real: o req.url pode trazer o bind interno
     (0.0.0.0) em vez do endereço público */
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
  const proto = req.headers.get("x-forwarded-proto") ?? "https";
  const base = host ? `${proto}://${host}` : new URL(req.url).origin;
  const resposta = NextResponse.redirect(new URL(destino, base), 303);

  if (ehVisual(v)) {
    resposta.cookies.set(COOKIE_VISUAL, v, {
      httpOnly: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      secure: process.env.NODE_ENV === "production",
    });
  }

  return resposta;
}
