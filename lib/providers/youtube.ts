import type { CatalogTrack, RotationArtist } from "../types.ts";

/**
 * YouTube Data API v3 — busca de artista e vídeos.
 *
 * Uso declarado na spec: fallback para quem não quer conta Spotify. O vídeo
 * vira `uri` (https://youtu.be/ID) e a reprodução é pelo iframe oficial do
 * YouTube. Nada é baixado: o export é manifest, não arquivo de áudio.
 */

const API = "https://www.googleapis.com/youtube/v3";

export function youtubeConfigured(): boolean {
  return Boolean(process.env.YOUTUBE_API_KEY);
}

function key(): string {
  const k = process.env.YOUTUBE_API_KEY;
  if (!k) throw new Error("YOUTUBE_API_KEY ausente no .env.local");
  return k;
}

interface YtSearchItem {
  id: { channelId?: string; videoId?: string };
  snippet: {
    title: string;
    channelTitle: string;
    channelId: string;
    thumbnails: { high?: { url: string }; medium?: { url: string } };
  };
}

async function ytGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const qs = new URLSearchParams({ ...params, key: key() });
  const res = await fetch(`${API}${path}?${qs}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`YouTube ${res.status}: ${await res.text()}`);
  return (await res.json()) as T;
}

export async function searchArtists(query: string, limit = 8): Promise<RotationArtist[]> {
  const data = await ytGet<{ items: YtSearchItem[] }>("/search", {
    part: "snippet",
    type: "channel",
    maxResults: String(limit),
    q: query,
  });
  return data.items.map((item) => ({
    id: `youtube:${item.id.channelId ?? item.snippet.channelId}`,
    name: item.snippet.title,
    provider: "youtube" as const,
    image: item.snippet.thumbnails.medium?.url ?? null,
    genres: [],
  }));
}

/** Vídeos do canal, paginado até `max` — a "discografia" do YouTube. */
export async function channelVideos(artistId: string, max = 500): Promise<CatalogTrack[]> {
  const channelId = artistId.replace("youtube:", "");
  const out: CatalogTrack[] = [];
  let pageToken = "";

  while (out.length < max) {
    const data = await ytGet<{
      items: YtSearchItem[];
      nextPageToken?: string;
    }>("/search", {
      part: "snippet",
      channelId,
      maxResults: "50",
      order: "date",
      type: "video",
      ...(pageToken ? { pageToken } : {}),
    });

    for (const item of data.items) {
      const videoId = item.id.videoId;
      if (!videoId) continue;
      out.push({
        id: `youtube:${videoId}`,
        artistId,
        artistName: item.snippet.channelTitle,
        title: item.snippet.title,
        album: item.snippet.channelTitle,
        cover: item.snippet.thumbnails.high?.url ?? null,
        durationMs: 0, // a busca não devolve duração; o player informa ao tocar
        uri: `https://youtu.be/${videoId}`,
        previewUrl: null,
        plays: null,
      });
    }

    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return out.slice(0, max);
}

export function embedUrl(uri: string): string {
  const id = uri.includes("youtu.be/") ? uri.split("youtu.be/")[1] : uri.split("v=")[1] ?? "";
  return `https://www.youtube.com/embed/${id.split("&")[0]}?autoplay=1&rel=0`;
}
