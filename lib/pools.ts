import { demoTracksFor } from "./demoCatalog.ts";
import * as spotify from "./providers/spotify.ts";
import * as youtube from "./providers/youtube.ts";
import type { CatalogTrack, ProviderId, RotationArtist } from "./types.ts";

/**
 * Busca o pool de faixas de cada artista, com cache em memória por processo.
 *
 * A discografia é cara (1 chamada por álbum), então o resultado fica quente
 * por 6 h: gerar o catálogo de novo no mesmo dia não bate na API outra vez.
 */

const TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; tracks: CatalogTrack[] }>();

export interface PoolResult {
  tracksByArtist: Record<string, CatalogTrack[]>;
  warnings: string[];
  usedDemo: boolean;
}

async function fetchPool(artist: RotationArtist, size: number): Promise<CatalogTrack[]> {
  const key = `${artist.provider}:${artist.id}:${size}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.tracks;

  let tracks: CatalogTrack[] = [];
  if (artist.provider === "spotify") tracks = await spotify.discography(artist.id);
  else if (artist.provider === "youtube") tracks = await youtube.channelVideos(artist.id);
  else tracks = demoTracksFor(artist, size);

  if (tracks.length === 0 && artist.provider === "demo") tracks = demoTracksFor(artist, size);

  cache.set(key, { at: Date.now(), tracks });
  return tracks;
}

export async function loadPools(
  artists: RotationArtist[],
  options: { demoSize?: number; provider?: ProviderId } = {},
): Promise<PoolResult> {
  const tracksByArtist: Record<string, CatalogTrack[]> = {};
  const warnings: string[] = [];
  let usedDemo = false;

  for (const artist of artists) {
    const provider = options.provider ?? artist.provider;
    try {
      const tracks = await fetchPool({ ...artist, provider }, options.demoSize ?? 120);
      tracksByArtist[artist.id] = tracks;
      if (provider === "demo") usedDemo = true;
      if (tracks.length === 0) {
        warnings.push(`${artist.name}: nenhuma música encontrada na fonte`);
      }
    } catch (error) {
      warnings.push(`${artist.name}: falha ao buscar (${(error as Error).message})`);
      tracksByArtist[artist.id] = [];
    }
  }

  return { tracksByArtist, warnings, usedDemo };
}
