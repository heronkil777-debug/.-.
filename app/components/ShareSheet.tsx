"use client";

import { useState } from "react";

import type { Catalog } from "../../lib/types.ts";
import { Check, Download } from "./icons";

interface Props {
  catalog: Catalog;
  onClose: () => void;
}

/**
 * Export do item 6: manifest para o RiffSimp, M3U8, CSV e playlist no Spotify.
 * Texto explícito: nada de áudio é baixado — só metadado e URI.
 */
export function ShareSheet({ catalog, onClose }: Props) {
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function download(format: "manifest" | "m3u8" | "csv") {
    setBusy(format);
    setError(null);
    try {
      const res = await fetch(`/api/export?format=${format}`);
      if (!res.ok) throw new Error((await res.json()).error ?? "falhou");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        format === "manifest"
          ? `vitrine-${catalog.date}.json`
          : format === "m3u8"
            ? `vitrine-${catalog.date}.m3u8`
            : `vitrine-${catalog.date}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setDone(format);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function exportSpotify() {
    setBusy("spotify");
    setError(null);
    try {
      const res = await fetch("/api/export?format=spotify", { method: "GET" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDone(`playlist criada: ${data.playlist.url}`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div
        className="glass w-[min(94vw,520px)] p-5"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Exportar catálogo"
      >
        <h2 className="display mb-1 text-[20px]">Levar para outro app</h2>
        <p className="meta mb-4 leading-relaxed">
          Sai só o índice — nome, artista e URI. Nenhum arquivo de música é baixado ou
          distribuído aqui: quem resolve o áudio é o player de cada app.
        </p>

        <div className="grid gap-2">
          <button
            type="button"
            onClick={() => download("manifest")}
            className="glass glass-hover flex items-center justify-between px-4 py-3 text-left"
          >
            <span>
              <span className="block text-[14px]">Manifest do RiffSimp</span>
              <span className="meta">JSON com name + artist + URI/videoId</span>
            </span>
            {done === "manifest" ? <Check /> : <Download />}
          </button>

          <button
            type="button"
            onClick={() => download("m3u8")}
            className="glass glass-hover flex items-center justify-between px-4 py-3 text-left"
          >
            <span>
              <span className="block text-[14px]">Playlist M3U8</span>
              <span className="meta">toca em VLC/player local via streaming</span>
            </span>
            {done === "m3u8" ? <Check /> : <Download />}
          </button>

          <button
            type="button"
            onClick={() => download("csv")}
            className="glass glass-hover flex items-center justify-between px-4 py-3 text-left"
          >
            <span>
              <span className="block text-[14px]">CSV</span>
              <span className="meta">conferir a matemática fora do app</span>
            </span>
            {done === "csv" ? <Check /> : <Download />}
          </button>

          <button
            type="button"
            onClick={exportSpotify}
            disabled={busy === "spotify"}
            className="glass glass-hover flex items-center justify-between px-4 py-3 text-left"
          >
            <span>
              <span className="block text-[14px]">Playlist no Spotify</span>
              <span className="meta">cria de verdade na sua conta (precisa login)</span>
            </span>
            <span className="meta">{busy === "spotify" ? "criando…" : "→"}</span>
          </button>
        </div>

        {done && !done.includes("http") && (
          <p className="meta mt-3 text-[12px]" style={{ color: "rgb(var(--accent-3))" }}>
            pronto: {done}
          </p>
        )}
        {done?.includes("http") && (
          <a
            href={done.replace("playlist criada: ", "")}
            target="_blank"
            rel="noreferrer"
            className="meta mt-3 block text-[12px] underline"
            style={{ color: "rgb(var(--accent-3))" }}
          >
            abrir playlist
          </a>
        )}
        {error && <p className="meta mt-3 text-[12px] text-red-300">{error}</p>}

        <div className="mt-4 flex justify-end">
          <button type="button" onClick={onClose} className="tap rounded-full px-4 text-[13px] text-white/70">
            fechar
          </button>
        </div>
      </div>
    </div>
  );
}
