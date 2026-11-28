import type { Catalog } from "./types.ts";

/**
 * Export SEM áudio.
 *
 * O que sai daqui é metadado: nome, artista, URI e id do vídeo. O RiffSimp
 * resolve a reprodução pelo próprio yt-dlp em streaming; o catálogo nunca
 * carrega um arquivo de música. Nada de "YouTube pra MP3" — é a diferença entre
 * uma playlist e uma cópia.
 */

export interface RiffSimpManifest {
  format: "riffsimp-manifest/v1";
  name: string;
  createdAt: string;
  sourceDate: string;
  trackCount: number;
  tracks: {
    index: number;
    title: string;
    artist: string;
    album: string;
    uri: string;
    /** quando o provider é YouTube, o id do vídeo — é o que o yt-dlp usa */
    videoId?: string;
    durationMs: number;
    reason: string;
  }[];
}

export function buildManifest(catalog: Catalog, name: string): RiffSimpManifest {
  return {
    format: "riffsimp-manifest/v1",
    name,
    createdAt: new Date().toISOString(),
    sourceDate: catalog.date,
    trackCount: catalog.entries.length,
    tracks: catalog.entries.map((entry, i) => {
      const videoId = entry.uri.includes("youtu.be/")
        ? entry.uri.split("youtu.be/")[1].split("&")[0]
        : undefined;
      return {
        index: i + 1,
        title: entry.title,
        artist: entry.artistName,
        album: entry.album,
        uri: entry.uri,
        ...(videoId ? { videoId } : {}),
        durationMs: entry.durationMs,
        reason: entry.reason,
      };
    }),
  };
}

/** M3U8 estendido: `#EXTINF` + `#EXTVLCOPT` com a URI. Player local toca direto. */
export function buildM3U8(catalog: Catalog, name: string): string {
  const lines: string[] = ["#EXTM3U", `#PLAYLIST:${name}`];
  for (const entry of catalog.entries) {
    const seconds = Math.round(entry.durationMs / 1000);
    lines.push(`#EXTINF:${seconds},${entry.artistName} - ${entry.title}`);
    lines.push(entry.uri);
  }
  return lines.join("\n");
}

/** CSV para planilha — útil para conferir a matemática fora do app. */
export function buildCsv(catalog: Catalog): string {
  const head = "slot,artista,musica,album,duracao_ms,motivo,dias_desde_ultima,uri";
  const rows = catalog.entries.map((e) =>
    [
      e.slot,
      quote(e.artistName),
      quote(e.title),
      quote(e.album),
      e.durationMs,
      e.reason,
      e.daysSinceShown ?? "",
      e.uri,
    ].join(","),
  );
  return [head, ...rows].join("\n");
}

function quote(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}
