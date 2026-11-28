import { NextResponse } from "next/server";

import { DEMO_ARTISTS, demoTracksFor, searchDemoArtists } from "../../../lib/demoCatalog.ts";
import * as spotify from "../../../lib/providers/spotify.ts";
import * as youtube from "../../../lib/providers/youtube.ts";
import type { RotationArtist } from "../../../lib/types.ts";

export const dynamic = "force-dynamic";

/**
 * Autocomplete de artista. Escolhe o provedor pelo que existe de credencial:
 * Spotify → YouTube → demo. A resposta diz qual foi usado, e a UI mostra isso.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim();
  const limit = Math.min(Number(url.searchParams.get("limit") ?? "8"), 20);

  let provider: "spotify" | "youtube" | "demo" = "demo";
  let artists: RotationArtist[] = [];
  let warning: string | null = null;

  if (spotify.spotifyConfigured()) {
    try {
      artists = await spotify.searchArtists(query, limit);
      provider = "spotify";
    } catch (error) {
      warning = `Spotify falhou (${(error as Error).message}); caindo para demo`;
    }
  }

  if (artists.length === 0 && youtube.youtubeConfigured()) {
    try {
      artists = await youtube.searchArtists(query, limit);
      provider = "youtube";
    } catch (error) {
      warning = `YouTube falhou (${(error as Error).message}); caindo para demo`;
    }
  }

  if (artists.length === 0) {
    artists = searchDemoArtists(query, limit);
    if (!warning) {
      warning =
        "sem SPOTIFY_CLIENT_ID nem YOUTUBE_API_KEY: mostrando o catálogo de demonstração";
    }
  }

  return NextResponse.json({
    provider,
    warning,
    configured: {
      spotify: spotify.spotifyConfigured(),
      youtube: youtube.youtubeConfigured(),
    },
    artists: artists.map((artist) => ({
      ...artist,
      // quantas faixas o artista entrega (no demo é previsível; nos reais só ao gerar)
      demoPool: artist.provider === "demo" ? demoTracksFor(artist, 120).length : null,
    })),
    totalDemo: DEMO_ARTISTS.length,
  });
}
