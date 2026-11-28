import { NextResponse, type NextRequest } from "next/server";

/**
 * Identidade anônima.
 *
 * Server Component não pode gravar cookie, então o id nascia em toda renderização
 * e o estado do usuário se perdia. Aqui o cookie é criado antes da página: a
 * sessão passa a ser estável. Quando o OAuth do Spotify entra em cena, ele é
 * quem manda no id — o resto do app não muda.
 */
export function middleware(request: NextRequest) {
  const existing = request.cookies.get("vitrine_uid")?.value;
  if (existing) return NextResponse.next();

  const id = crypto.randomUUID();
  const headers = new Headers(request.headers);
  // repassa o cookie para ESTA renderização (o Server Component já o enxerga)
  const previous = request.headers.get("cookie");
  headers.set("cookie", previous ? `${previous}; vitrine_uid=${id}` : `vitrine_uid=${id}`);

  const response = NextResponse.next({ request: { headers } });
  // e grava no navegador para as próximas
  response.cookies.set("vitrine_uid", id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}

export const config = {
  matcher: ["/", "/api/catalog/:path*", "/api/favorite/:path*", "/api/settings/:path*", "/api/export/:path*"],
};
