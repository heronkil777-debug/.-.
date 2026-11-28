"use client";

import type { CatalogEntry } from "../../lib/types.ts";
import { Next, Pause, Play, Prev, Star } from "./icons";

interface Props {
  entry: CatalogEntry | null;
  playing: boolean;
  currentMs: number;
  durationMs: number;
  progress: number;
  isFavorite: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (ms: number) => void;
  onFavorite: () => void;
  onClose: () => void;
  embedUrl: string | null;
}

function fmt(ms: number) {
  const t = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

/** Tela cheia "Tocando agora" (item 9, celular) — mesma linguagem de vidro. */
export function NowPlaying({
  entry,
  playing,
  currentMs,
  durationMs,
  progress,
  isFavorite,
  onToggle,
  onPrev,
  onNext,
  onSeek,
  onFavorite,
  onClose,
  embedUrl,
}: Props) {
  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col px-5 pb-8 pt-5"
      style={{ background: "rgba(6,6,11,0.55)", backdropFilter: "blur(28px)" }}
      role="dialog"
      aria-label="Tocando agora"
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onClose}
          className="tap rounded-full px-3 text-[13px] text-white/70"
          aria-label="Fechar"
        >
          fechar
        </button>
        <p className="meta uppercase tracking-[0.16em]">tocando agora</p>
        <button
          type="button"
          onClick={onFavorite}
          className="tap rounded-full px-2"
          aria-label="Favoritar"
          style={{ color: isFavorite ? "rgb(var(--accent-2))" : "rgba(255,255,255,0.5)" }}
        >
          <Star filled={isFavorite} size={19} />
        </button>
      </div>

      <div className="mt-6 flex flex-1 flex-col items-center justify-center gap-6">
        <div
          className="relative aspect-square w-[min(78vw,340px)] overflow-hidden rounded-[22px]"
          style={{ boxShadow: "0 30px 90px rgba(0,0,0,0.55)" }}
        >
          {entry.cover && <img src={entry.cover} alt="" className="h-full w-full object-cover" />}
        </div>

        <div className="w-full max-w-[420px] text-center">
          <h2 className="display text-[24px] leading-tight">{entry.title}</h2>
          <p className="meta mt-1">{entry.artistName}</p>
        </div>

        {embedUrl ? (
          <div className="w-full max-w-[420px] overflow-hidden rounded-xl">
            <iframe
              src={embedUrl}
              title={`Player oficial: ${entry.title}`}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
              style={{ border: 0 }}
            />
          </div>
        ) : (
          <>
            <div className="w-full max-w-[420px]">
              <input
                type="range"
                min={0}
                max={Math.max(1, durationMs)}
                value={Math.min(currentMs, durationMs || 1)}
                onChange={(e) => onSeek(Number(e.target.value))}
                className="h-1 w-full cursor-pointer appearance-none rounded-full"
                aria-label="Progresso"
                style={{
                  background: `linear-gradient(90deg, rgb(var(--accent-1)) ${progress * 100}%, rgba(255,255,255,0.14) ${
                    progress * 100
                  }%)`,
                }}
              />
              <div className="meta tabular mt-1 flex justify-between">
                <span>{fmt(currentMs)}</span>
                <span>{fmt(durationMs)}</span>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <button type="button" onClick={onPrev} className="tap rounded-full px-3" aria-label="Anterior">
                <Prev size={22} />
              </button>
              <button
                type="button"
                onClick={onToggle}
                className="grid h-16 w-16 place-items-center rounded-full"
                aria-label={playing ? "Pausar" : "Tocar"}
                style={{
                  background: "linear-gradient(180deg, rgba(var(--accent-1),0.95), rgba(var(--accent-3),0.85))",
                  color: "#08080e",
                  boxShadow: "0 14px 40px rgba(var(--accent-1), 0.4)",
                }}
              >
                {playing ? <Pause size={24} /> : <Play size={24} />}
              </button>
              <button type="button" onClick={onNext} className="tap rounded-full px-3" aria-label="Próxima">
                <Next size={22} />
              </button>
            </div>
          </>
        )}
      </div>

      <p className="meta mt-4 text-center text-[11px] opacity-60">
        deslize no mini-player para trocar de faixa
      </p>
    </div>
  );
}
