"use client";

import { useMemo, useState, type RefObject } from "react";

import type { Catalog, CatalogEntry, TrackHistory } from "../../lib/types.ts";
import { ShareSheet } from "./ShareSheet";
import { TrackRow } from "./TrackRow";
import { Download, Gear } from "./icons";

interface Props {
  catalog: Catalog;
  history: Record<string, TrackHistory>;
  today: string;
  playingIndex: number;
  playing: boolean;
  scrollRef: RefObject<HTMLDivElement | null>;
  onPlay: (index: number) => void;
  onFavorite: (entry: CatalogEntry) => void;
  onUnfavorite: (entry: CatalogEntry) => void;
  onEditInterval: (entry: CatalogEntry) => void;
  onRegenerate: () => void;
  generating: boolean;
}

type Filter = "todos" | "ineditas" | "favoritas" | "repetidas";

export function CatalogPanel({
  catalog,
  history,
  today,
  playingIndex,
  playing,
  scrollRef,
  onPlay,
  onFavorite,
  onUnfavorite,
  onEditInterval,
  onRegenerate,
  generating,
}: Props) {
  const [filter, setFilter] = useState<Filter>("todos");
  const [exportOpen, setExportOpen] = useState(false);
  const [diagOpen, setDiagOpen] = useState(false);

  const rows = useMemo(() => {
    const entries = catalog.entries;
    if (filter === "ineditas")
      return entries.filter(
        (e) => e.reason === "FRESH_NEVER_SHOWN" || e.reason === "FRESH_REDISCOVERED",
      );
    if (filter === "favoritas") return entries.filter((e) => e.reason === "FAVORITE_DUE");
    if (filter === "repetidas") return entries.filter((e) => e.reason === "REPEAT_DELIBERATE");
    return entries;
  }, [catalog.entries, filter]);

  const d = catalog.diagnostics;
  const [y, m, day] = today.split("-");

  return (
    <>
      <section className="glass flex min-h-0 flex-1 flex-col overflow-hidden">
        {/* cabeçalho do catálogo */}
        <header className="border-b border-white/8 px-4 pb-3 pt-4 sm:px-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="meta mb-1 uppercase tracking-[0.14em]">catálogo do dia</p>
              <h1 className="display text-[26px] sm:text-[32px]">
                {day}/{m}/{y}
              </h1>
              <p className="meta mt-1">
                {d.total} músicas · {d.fresh} inéditas ({d.freshPct}%) · {d.favorites} favorita(s) ·{" "}
                {d.repeats} repetida(s)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="tap flex items-center gap-2 rounded-full border border-white/10 px-3 text-[12.5px] text-white/80 hover:border-white/25"
              >
                <Download size={15} /> exportar
              </button>
              <button
                type="button"
                onClick={onRegenerate}
                disabled={generating}
                className="tap rounded-full border border-white/10 px-3 text-[12.5px] text-white/80 hover:border-white/25 disabled:opacity-40"
              >
                {generating ? "…" : "gerar agora"}
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {(
              [
                ["todos", `todos ${d.total}`],
                ["ineditas", `inéditas ${d.fresh}`],
                ["favoritas", `favoritas ${d.favorites}`],
                ["repetidas", `repetidas ${d.repeats}`],
              ] as [Filter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                data-active={filter === key}
                className="chip px-3 text-[12px]"
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setDiagOpen((v) => !v)}
              className="ml-auto flex items-center gap-1.5 text-[12px] text-white/55 hover:text-white"
              aria-expanded={diagOpen}
            >
              <Gear size={15} /> por que estas músicas
            </button>
          </div>

          {diagOpen && (
            <div className="mt-3 rounded-xl border border-white/8 bg-black/25 p-3">
              <p className="meta mb-2">
                repartição por artista — a sobra do item 2 vai para os primeiros da lista
              </p>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {catalog.shares.map((share) => (
                  <div
                    key={share.artistId}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white/4 px-2 py-1.5 text-[12px]"
                  >
                    <span className="truncate">{share.artistName}</span>
                    <span className="tabular shrink-0 text-white/60">
                      {share.delivered}/{share.quota}
                      {share.favoriteSlots > 0 && (
                        <span style={{ color: "rgb(var(--accent-2))" }}> · ♥{share.favoriteSlots}</span>
                      )}
                      {share.shortfall > 0 && (
                        <span className="text-amber-300/90"> · falta {share.shortfall}</span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
              {d.notes.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {d.notes.map((note, i) => (
                    <li key={i} className="meta text-[11.5px] leading-relaxed">
                      · {note}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {d.belowFreshFloor && (
            <p
              className="mt-2 rounded-lg px-2 py-1.5 text-[11.5px] leading-relaxed"
              style={{ background: "rgba(255,190,90,0.10)", color: "rgba(255,205,130,0.95)" }}
            >
              o catálogo de hoje tem menos de 85% de inéditas porque a discografia escolhida não
              enche {catalog.config.catalogSize} vagas sem repetir.
            </p>
          )}
        </header>

        {/* lista */}
        <div ref={scrollRef} className="scroll-fina flex-1 overflow-y-auto px-2 py-2 sm:px-3">
          <div className="overlay-panel overflow-hidden">
            {rows.map((entry) => {
              const index = catalog.entries.indexOf(entry);
              return (
                <TrackRow
                  key={entry.id}
                  entry={entry}
                  history={history[entry.id]}
                  active={index === playingIndex}
                  playing={playing}
                  onPlay={() => onPlay(index)}
                  onFavorite={() => onFavorite(entry)}
                  onUnfavorite={() => onUnfavorite(entry)}
                  onEditInterval={() => onEditInterval(entry)}
                />
              );
            })}
            {rows.length === 0 && (
              <p className="meta px-3 py-10 text-center">nada neste filtro hoje</p>
            )}
          </div>
        </div>
      </section>

      {exportOpen && <ShareSheet catalog={catalog} onClose={() => setExportOpen(false)} />}
    </>
  );
}
