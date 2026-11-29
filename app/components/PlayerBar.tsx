"use client";

import type { CatalogEntry } from "../../lib/types.ts";
import { Next, Pause, Play, Prev, Repeat, Shuffle, Volume } from "./icons";

function fmt(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

interface Props {
  entry: CatalogEntry | null;
  playing: boolean;
  mode: string;
  currentMs: number;
  durationMs: number;
  progress: number;
  shuffle: boolean;
  repeat: boolean;
  volume: number;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (ms: number) => void;
  onShuffle: () => void;
  onRepeat: () => void;
  onVolume: (v: number) => void;
  onExpand: () => void;
}

export function PlayerBar({
  entry,
  playing,
  mode,
  currentMs,
  durationMs,
  progress,
  shuffle,
  repeat,
  volume,
  onToggle,
  onPrev,
  onNext,
  onSeek,
  onShuffle,
  onRepeat,
  onVolume,
  onExpand,
}: Props) {
  const external = mode === "embed" || mode === "youtube";

  return (
    <div
      className="glass fixed inset-x-0 bottom-16 z-30 sm:bottom-0 mx-auto flex h-[var(--player-h)] max-w-none items-center gap-3 rounded-none border-x-0 border-b-0 px-3 sm:bottom-3 sm:mx-3 sm:h-[84px] sm:rounded-[18px] sm:border-x sm:border-b"
      style={{ backdropFilter: "blur(24px) saturate(170%)" }}
    >
      <button
        type="button"
        onClick={onExpand}
        className="flex min-w-0 items-center gap-3 text-left"
        aria-label="Abrir tocando agora"
      >
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[10px] bg-white/5 sm:h-14 sm:w-14">
          {entry?.cover ? <img src={entry.cover} alt="" className="h-full w-full object-cover" /> : null}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[14px] font-medium leading-tight">{entry?.title ?? "nada tocando"}</p>
          <p className="meta truncate">{entry?.artistName ?? "escolha uma faixa"}</p>
          {external && (
            <p className="meta truncate text-[10.5px] opacity-70">
              no player oficial · {mode === "youtube" ? "YouTube" : "Spotify"}
            </p>
          )}
        </div>
      </button>

      {/* controles centrais */}
      <div className="ml-auto flex items-center gap-1 sm:ml-6 sm:gap-2">
        <button
          type="button"
          onClick={onShuffle}
          aria-pressed={shuffle}
          aria-label="Aleatório"
          className="tap hidden place-items-center rounded-full px-2 sm:grid"
          style={{ color: shuffle ? "rgb(var(--accent-1))" : "rgba(255,255,255,0.55)" }}
        >
          <Shuffle size={17} />
        </button>
        <button
          type="button"
          onClick={onPrev}
          aria-label="Anterior"
          className="tap grid place-items-center rounded-full px-2 text-white/75 hover:text-white"
        >
          <Prev size={17} />
        </button>
        <button
          type="button"
          onClick={onToggle}
          aria-label={playing ? "Pausar" : "Tocar"}
          className="grid h-11 w-11 place-items-center rounded-full transition hover:scale-[1.03]"
          style={{
            background: "linear-gradient(180deg, rgba(var(--accent-1),0.95), rgba(var(--accent-3),0.85))",
            color: "#08080e",
            boxShadow: "0 8px 26px rgba(var(--accent-1), 0.35)",
          }}
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label="Próxima"
          className="tap grid place-items-center rounded-full px-2 text-white/75 hover:text-white"
        >
          <Next size={17} />
        </button>
        <button
          type="button"
          onClick={onRepeat}
          aria-pressed={repeat}
          aria-label="Repetir catálogo"
          className="tap hidden place-items-center rounded-full px-2 sm:grid"
          style={{ color: repeat ? "rgb(var(--accent-1))" : "rgba(255,255,255,0.55)" }}
        >
          <Repeat size={17} on={repeat} />
        </button>
      </div>

      {/* progresso + volume (desktop) */}
      <div className="hidden flex-1 items-center gap-3 sm:flex">
        <span className="meta tabular w-9 text-right">{fmt(currentMs)}</span>
        <input
          type="range"
          min={0}
          max={Math.max(1, durationMs)}
          value={Math.min(currentMs, durationMs || 1)}
          onChange={(e) => onSeek(Number(e.target.value))}
          disabled={external}
          aria-label="Progresso"
          className="h-1 w-full cursor-pointer appearance-none rounded-full outline-none"
          style={{
            background: `linear-gradient(90deg, rgb(var(--accent-1)) ${progress * 100}%, rgba(255,255,255,0.13) ${
              progress * 100
            }%)`,
          }}
        />
        <span className="meta tabular w-9">{fmt(durationMs)}</span>
        <div className="ml-2 flex items-center gap-2">
          <Volume size={16} level={volume} />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => onVolume(Number(e.target.value))}
            aria-label="Volume"
            className="h-1 w-16 cursor-pointer appearance-none rounded-full"
            style={{
              background: `linear-gradient(90deg, rgba(255,255,255,0.65) ${volume * 100}%, rgba(255,255,255,0.13) ${
                volume * 100
              }%)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
