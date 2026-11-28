import type { CatalogTrack, RotationArtist } from "../types.ts";

/**
 * Spotify Web API.
 *
 * - Busca/top tracks/discografia usam Client Credentials (sem login, dado público).
 * - O usuário só faz OAuth quando quer Web Playback SDK (Premium) ou exportar
 *   playlist na conta dele. O token do usuário nunca fica neste módulo: quem
 *   guarda é o cookie de sessão (httpOnly).
 *
 * Sem "scraping": só endpoints oficiais, com retry curto em 429 respeitando
 * o header Retry-After.
 */

const ACCOUNTS = "https://accounts.spotify.com";
const API = "https://api.spotify.com/v1";

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

let cached: { token: string; expiresAt: number } | null = null;

export function spotifyConfigured(): boolean {
  return Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET);
}

/** Token de app (Client Credentials). Cacheado até 60 s antes de expirar. */
export async function appToken(): Promise<string> {
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) throw new Error("SPOTIFY_CLIENT_ID/SECRET ausentes no .env.local");

  const basic = Buffer.from(`${id}:${secret}`).toString("base64");
  const res = await fetch(`${ACCOUNTS}/api/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Spotify token ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as TokenResponse;
  cached = { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

async function spotifyGet<T>(path: string, token: string, attempt = 0): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (res.status === 429 && attempt < 2) {
    const wait = Number(res.headers.get("retry-after") ?? "1");
    await new Promise((r) => setTimeout(r, Math.min(wait, 5) * 1000));
    return spotifyGet<T>(path, token, attempt + 1);
  }
  if (!res.ok) throw new Error(`Spotify ${res.status} em ${path}`);
  return (await res.json()) as T;
}

interface SpotifyImage { url: string; width: number; height: number }
interface SpotifyArtist { id: string; name: string; images?: SpotifyImage[]; genres?: string[] }
interface SpotifyTrack {
  id: string;
  name: string;
  duration_ms: number;
  preview_url: string | null;
  popularity: number;
  uri: string;
  artists: { id: string; name: string }[];
  album: { name: string; images: SpotifyImage[] };
}

export function toTrack(t: SpotifyTrack): CatalogTrack {
  const images = [...(t.album.images ?? [])].sort((a, b) => b.width - a.width);
  return {
    id: `spotify:${t.id}`,
    artistId: `spotify:${t.artists[0]?.id ?? "unknown"}`,
    artistName: t.artists.map((a) => a.name).join(", "),
    title: t.name,
    album: t.album.name,
    cover: images[0]?.url ?? null,
    durationMs: t.duration_ms,
    uri: t.uri,
    previewUrl: t.preview_url,
    plays: t.popularity,
  };
}

export async function searchArtists(query: string, limit = 8): Promise<RotationArtist[]> {
  const token = await appToken();
  const data = await spotifyGet<{ artists: { items: SpotifyArtist[] } }>(
    `/search?type=artist&limit=${limit}&q=${encodeURIComponent(query)}`,
    token,
  );
  return data.artists.items.map((a) => ({
    id: `spotify:${a.id}`,
    name: a.name,
    provider: "spotify" as const,
    image: a.images?.[a.images.length - 1]?.url ?? null,
    genres: a.genres?.slice(0, 2) ?? [],
  }));
}

/**
 * Toda a discografia: álbuns + singles + compilações, com as faixas de cada um.
 * É o que permite encher 75 vagas de um artista só sem repetir.
 */
export async function discography(artistId: string, maxTracks = 700): Promise<CatalogTrack[]> {
  const token = await appToken();
  const bare = artistId.replace("spotify:", "");
  const out = new Map<string, CatalogTrack>();
  let url: string | null =
    `/artists/${bare}/albums?include_groups=album,single,compilation&limit=50&market=BR`;

  while (url && out.size < maxTracks) {
    const page: { items: { id: string }[]; next: string | null } = await spotifyGet(url, token);
    for (const album of page.items) {
      if (out.size >= maxTracks) break;
      const detail: { tracks: { items: SpotifyTrack[]; next: string | null } } = await spotifyGet(
        `/albums/${album.id}/tracks?limit=50&market=BR`,
        token,
      );
      for (const track of detail.tracks.items) {
        if (!track?.id) continue;
        const mapped = toTrack(track);
        if (!out.has(mapped.id)) out.set(mapped.id, mapped);
      }
    }
    url = page.next ? page.next.replace(API, "") : null;
  }
  return [...out.values()];
}

export async function topTracks(artistId: string, market = "BR"): Promise<CatalogTrack[]> {
  const token = await appToken();
  const bare = artistId.replace("spotify:", "");
  const data = await spotifyGet<{ tracks: SpotifyTrack[] }>(
    `/artists/${bare}/top-tracks?market=${market}`,
    token,
  );
  return data.tracks.map(toTrack);
}

/** Exportar: playlist na conta do usuário (precisa de OAuth com scope playlist-modify-private). */
export async function createPlaylist(
  userToken: string,
  name: string,
  uris: string[],
  description: string,
): Promise<{ id: string; url: string }> {
  const me = await fetch(`${API}/me`, { headers: { Authorization: `Bearer ${userToken}` } });
  if (!me.ok) throw new Error("token do usuário inválido — refaça o login com Spotify");
  const { id: userId } = (await me.json()) as { id: string };

  const created = await fetch(`${API}/users/${userId}/playlists`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${userToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, description, public: false }),
  });
  if (!created.ok) throw new Error(`criar playlist: ${created.status} ${await created.text()}`);
  const playlist = (await created.json()) as { id: string; external_urls: { spotify: string } };

  // a API aceita 100 por vez; aqui são 75 no máximo
  const added = await fetch(`${API}/playlists/${playlist.id}/tracks`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${userToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ uris: uris.slice(0, 100) }),
  });
  if (!added.ok) throw new Error(`adicionar faixas: ${added.status} ${await added.text()}`);

  return { id: playlist.id, url: playlist.external_urls.spotify };
}
