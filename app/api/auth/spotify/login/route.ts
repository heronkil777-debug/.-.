import { NextResponse } from "next/server";
import crypto from "node:crypto";

export const dynamic = "force-dynamic";

/**
 * Início do OAuth do Spotify (Authorization Code).
 * Só é necessário para Web Playback SDK (Premium) e para exportar playlist na
 * conta. Sem isso o app funciona: busca via Client Credentials e toca via
 * embed oficial.
 */
export async function GET() {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const redirect = process.env.SPOTIFY_REDIRECT_URI;
  if (!id || !redirect) {
    return NextResponse.json(
      { error: "defina SPOTIFY_CLIENT_ID e SPOTIFY_REDIRECT_URI no .env.local" },
      { status: 400 },
    );
  }

  const state = crypto.randomBytes(16).toString("hex");
  const scope = [
    "user-read-private",
    "playlist-modify-private",
    "streaming",
    "user-read-playback-state",
    "user-modify-playback-state",
  ].join(" ");

  const url = new URL("https://accounts.spotify.com/authorize");
  url.searchParams.set("client_id", id);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", redirect);
  url.searchParams.set("scope", scope);
  url.searchParams.set("state", state);

  const res = NextResponse.redirect(url.toString());
  res.cookies.set("spotify_state", state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  return res;
}
