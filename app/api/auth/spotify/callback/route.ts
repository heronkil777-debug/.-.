import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

/** Troca o code por token do usuário e guarda em cookie httpOnly. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const jar = await cookies();
  const expected = jar.get("spotify_state")?.value;

  if (!code || !state || state !== expected) {
    return NextResponse.json({ error: "state inválido — refaça o login" }, { status: 400 });
  }

  const id = process.env.SPOTIFY_CLIENT_ID!;
  const secret = process.env.SPOTIFY_CLIENT_SECRET!;
  const redirect = process.env.SPOTIFY_REDIRECT_URI!;

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirect,
    }),
  });

  if (!res.ok) {
    return NextResponse.json({ error: `token ${res.status}` }, { status: 400 });
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };

  const out = NextResponse.redirect(new URL("/?spotify=ok", url));
  out.cookies.set("spotify_token", data.access_token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: Math.max(60, data.expires_in - 60),
  });
  return out;
}
