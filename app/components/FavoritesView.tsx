"use client";

import type { Catalog, TrackHistory } from "../../lib/types.ts";
import { daysBetween } from "../../lib/quota.ts";
import { Star } from "./icons";

interface Props {
  history: Record<string, TrackHistory>;
  catalog: Catalog | null;
  today: string;
  onEditInterval: (trackId: string, artistId: string, current: number) => void;
}

/**
 * Favoritos com o estado real da regra: quando vence, quando aparece de novo.
 * "vence em N dias" é calculado, não decorado.
 */
export function FavoritesView({ history, catalog, today, onEditInterval }: Props) {
  const favorites = Object.values(history)
    .filter((h) => h.favorite)
    .sort((a, b) => {
      const dueA = a.lastShown ? daysBetween(a.lastShown, today) : 999;
      const dueB = b.lastShown ? daysBetween(b.lastShown, today) : 999;
      return dueB / (b.repeatEveryDays || 3) - dueA / (a.repeatEveryDays || 3);
    });

  const titleOf = (trackId: string) =>
    catalog?.entries.find((e) => e.id === trackId) ?? null;

  return (
    <section className="glass flex min-h-0 flex-1 flex-col overflow-hidden">
      <header className="border-b border-white/8 px-4 pb-3 pt-4 sm:px-5">
        <p className="meta uppercase tracking-[0.14em]">favoritos</p>
        <h1 className="display text-[26px]">repetição garantida</h1>
        <p className="meta mt-1">
          {favorites.length} favorita(s). Cada uma entra no dia em que o intervalo vence — mesmo
          que estoure a cota de repetição do dia.
        </p>
      </header>

      <div className="scroll-fina flex-1 overflow-y-auto px-2 py-2 sm:px-3">
        {favorites.length === 0 && (
          <p className="meta px-3 py-12 text-center leading-relaxed">
            nenhuma favorita ainda.
            <br />
            toque na estrela de qualquer música do catálogo e escolha o intervalo.
          </p>
        )}

        <div className="grid gap-1.5">
          {favorites.map((fav) => {
            const since = fav.lastShown ? daysBetween(fav.lastShown, today) : null;
            const every = fav.repeatEveryDays || 3;
            const due = since === null || since >= every;
            const inDays = since === null ? 0 : Math.max(0, every - since);
            const track = titleOf(fav.trackId);

            return (
              <div key={fav.trackId} className="glass glass-hover glass-lite flex items-center gap-3 px-3 py-2.5">
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[10px] bg-white/5">
                  {track?.cover && <img src={track.cover} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px]">{track?.title ?? fav.trackId}</p>
                  <p className="meta truncate">
                    {track?.artistName ?? fav.artistId} · apareceu {fav.timesShown}×
                    {since !== null ? ` · última vez há ${since}d` : ""}
                  </p>
                </div>
                <span
                  className="tabular shrink-0 rounded-full px-2.5 py-1 text-[11.5px]"
                  style={{
                    background: due ? "rgba(var(--accent-2), 0.18)" : "rgba(255,255,255,0.06)",
                    color: due ? "rgb(var(--accent-2))" : "rgba(255,255,255,0.6)",
                  }}
                >
                  {due ? "vence hoje" : `vence em ${inDays}d`}
                </span>
                <button
                  type="button"
                  onClick={() => onEditInterval(fav.trackId, fav.artistId, every)}
                  className="tap flex items-center gap-1 rounded-full px-2 text-[12px] text-white/65 hover:text-white"
                  aria-label="Alterar intervalo"
                >
                  <Star filled size={14} /> {every}d
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
