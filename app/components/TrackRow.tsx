"use client";

import type { CatalogEntry, TrackHistory } from "../../lib/types.ts";
import { Star } from "./icons";

function fmt(ms: number): string {
  if (!ms) return "—";
  const total = Math.round(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

const REASON_LABEL: Record<string, string> = {
  FRESH_NEVER_SHOWN: "inédita",
  FRESH_REDISCOVERED: "redescoberta",
  FAVORITE_DUE: "favorita",
  REPEAT_DELIBERATE: "repetida",
};

interface Props {
  entry: CatalogEntry;
  history?: TrackHistory;
  active: boolean;
  playing: boolean;
  onPlay: () => void;
  onFavorite: () => void;
  onUnfavorite: () => void;
  onEditInterval: () => void;
}

export function TrackRow({
  entry,
  history,
  active,
  playing,
  onPlay,
  onFavorite,
  onUnfavorite,
  onEditInterval,
}: Props) {
  const isFav = Boolean(history?.favorite);
  return (
    <div
      className="track-row group grid-cols-[26px_38px_minmax(0,1fr)_auto] sm:grid-cols-[28px_42px_minmax(0,1fr)_auto_auto_auto]"
      data-active={active}
    >
      {/* número / play */}
      <button
        type="button"
        onClick={onPlay}
        aria-label={playing && active ? `Pausar ${entry.title}` : `Tocar ${entry.title}`}
        className="tabular tap grid h-7 w-7 place-items-center rounded-full text-[12.5px] text-white/55 transition hover:bg-white/10 hover:text-white"
      >
        {playing && active ? (
          <span className="flex gap-[2px]">
            <span className="block h-3 w-[2px] bg-white" />
            <span className="block h-3 w-[2px] bg-white" />
          </span>
        ) : (
          String(entry.slot).padStart(2, "0")
        )}
      </button>

      <div className="relative h-[38px] w-[38px] overflow-hidden rounded-[8px] bg-white/5">
        {entry.cover ? (
          <img src={entry.cover} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : null}
      </div>

      <div className="min-w-0">
        <p className="truncate text-[15px] leading-tight text-white/96">{entry.title}</p>
        <p className="meta truncate">
          {entry.artistName}
          <span className="sm:hidden">
            {" · "}
            {REASON_LABEL[entry.reason]} · {fmt(entry.durationMs)}
          </span>
          {entry.daysSinceShown !== null && (
            <span className="hidden opacity-70 sm:inline"> · {entry.daysSinceShown}d atrás</span>
          )}
        </p>
      </div>

      <div className="hidden items-center gap-2 sm:flex">
        <span
          className="rounded-full px-2 py-[3px] text-[10.5px] uppercase tracking-wide"
          style={{
            color:
              entry.reason === "FAVORITE_DUE"
                ? "rgb(var(--accent-2))"
                : entry.reason === "REPEAT_DELIBERATE"
                  ? "rgba(255,255,255,0.55)"
                  : "rgba(255,255,255,0.42)",
            background: "rgba(255,255,255,0.05)",
          }}
          title="por que esta música está no catálogo de hoje"
        >
          {REASON_LABEL[entry.reason]}
        </span>
        <span className="meta tabular w-11 text-right">{fmt(entry.durationMs)}</span>
      </div>

      <div className="flex items-center justify-end gap-1">
        {isFav && (
          <button
            type="button"
            onClick={onEditInterval}
            className="meta tap rounded-full px-2 text-[11px] hover:text-white"
            title="Alterar intervalo de repetição"
          >
            {history?.repeatEveryDays ?? 3}d
          </button>
        )}
        <button
          type="button"
          onClick={isFav ? onUnfavorite : onFavorite}
          aria-label={isFav ? "Desfavoritar" : "Favoritar"}
          aria-pressed={isFav}
          className="tap grid place-items-center rounded-full px-2 transition"
          style={{ color: isFav ? "rgb(var(--accent-2))" : "rgba(255,255,255,0.42)" }}
        >
          <Star filled={isFav} size={17} />
        </button>
      </div>
    </div>
  );
}
