"use client";

import { useMemo, useState } from "react";
import type { RotationArtist } from "../../lib/types.ts";
import { coverFor, demoTracksFor } from "../../lib/demoCatalog.ts";
import { splitQuota } from "../../lib/quota.ts";
import { Search, Plus, X } from "./icons";

/**
 * Primeira tela: escolher de 1 a 25 artistas.
 *
 * Layout em duas colunas no desktop — à esquerda a busca e os artistas
 * escolhidos, à direita o acervo de um toque e a prévia da conta do dia. A
 * primeira versão jogava tudo numa coluna de 720px e sobrava um vazio morto
 * embaixo; aqui a altura é preenchida com informação útil.
 */

const MAX = 25;

interface Props {
  selected: RotationArtist[];
  onChange: (artists: RotationArtist[]) => void;
  onGenerate: () => void;
  generating: boolean;
  results: RotationArtist[];
  loading: boolean;
  provider: string;
  query: string;
  onQuery: (q: string) => void;
  open: boolean;
  onOpen: (open: boolean) => void;
}

export function ArtistPicker({
  selected,
  onChange,
  onGenerate,
  generating,
  results,
  loading,
  provider,
  query,
  onQuery,
  open,
  onOpen,
}: Props) {
  const [touched, setTouched] = useState(false);
  const selectedIds = useMemo(() => new Set(selected.map((a) => a.id)), [selected]);

  function add(artist: RotationArtist) {
    if (selectedIds.has(artist.id) || selected.length >= MAX) return;
    onChange([...selected, artist]);
    onQuery("");
  }

  function remove(id: string) {
    onChange(selected.filter((a) => a.id !== id));
  }

  // prévia da matemática do item 2 (mesma função que o motor usa)
  const quota = splitQuota(Math.max(selected.length, 1));
  const perArtist = selected.length > 0 ? quota.slice(0, selected.length) : [];
  const distinct = perArtist.filter((n, i) => n !== perArtist[i - 1]).length;

  const warning =
    selected.length >= MAX
      ? `limite de ${MAX} artistas atingido`
      : selected.length >= 20
        ? `${MAX - selected.length} vaga(s) restante(s)`
        : null;

  return (
    <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* ---------------------------------------------------------------- coluna 1 */}
      <section className="glass flex flex-col p-4 sm:p-5">
        <header className="mb-3 flex items-center justify-between gap-2">
          <h2 className="display text-[18px]">Seus artistas</h2>
          <span className="meta tabular flex items-center gap-2 text-[11.5px]">
            <span className={selected.length > 0 ? "text-white/85" : undefined}>
              {selected.length}/{MAX}
            </span>
            <span className="rounded-full bg-white/5 px-2 py-[2px] text-[10px] uppercase tracking-wide">
              {provider}
            </span>
          </span>
        </header>

        {/* escolhidos, em primeiro plano */}
        <ul className="mb-3 flex flex-wrap gap-1.5">
          {selected.length === 0 && (
            <li className="meta text-[12px]">ninguém ainda — clique num nome à direita</li>
          )}
          {selected.map((artist, i) => (
            <li key={artist.id}>
              <span className="chip flex min-h-0 items-center gap-1.5 py-[3px] pl-1.5 pr-[3px] text-[12.5px]">
                <span className="tabular text-[10px] text-white/40">{String(i + 1).padStart(2, "0")}</span>
                <span className="max-w-[130px] truncate">{artist.name}</span>
                <button
                  type="button"
                  onClick={() => remove(artist.id)}
                  aria-label={`Remover ${artist.name}`}
                  className="grid h-5 w-5 place-items-center rounded-full text-white/45 transition hover:bg-white/12 hover:text-white"
                >
                  <X size={11} />
                </button>
              </span>
            </li>
          ))}
        </ul>

        {/* busca */}
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35">
            <Search size={15} />
          </span>
          <input
            value={query}
            onChange={(e) => {
              onQuery(e.target.value);
              onOpen(true);
              setTouched(true);
            }}
            onFocus={() => onOpen(true)}
            onBlur={() => setTimeout(() => onOpen(false), 140)}
            placeholder={provider === "demo" ? "buscar no acervo de demonstração…" : "buscar artista no Spotify…"}
            aria-label="Buscar artista"
            className="tap h-10 w-full rounded-xl border border-white/10 bg-black/30 pl-9 pr-3 text-[13.5px] outline-none transition placeholder:text-white/30 focus:border-white/25"
          />
          {loading && <span className="meta absolute right-3 top-1/2 -translate-y-1/2">…</span>}

          {open && touched && results.length > 0 && (
            <ul className="glass glass-lite absolute left-0 right-0 top-11 z-20 max-h-60 overflow-auto p-1.5 scroll-fina">
              {results.map((artist) => {
                const already = selectedIds.has(artist.id);
                return (
                  <li key={artist.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => add(artist)}
                      disabled={already || selected.length >= MAX}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/10 disabled:opacity-40"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-white/10 text-[11px]">
                        {artist.image ? (
                          <img src={artist.image} alt="" className="h-full w-full object-cover" />
                        ) : (
                          artist.name.slice(0, 1)
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px]">{artist.name}</span>
                        <span className="meta block truncate text-[11px]">
                          {artist.genres && artist.genres.length > 0
                            ? artist.genres.slice(0, 2).join(" · ")
                            : "gênero n/d"}
                          {already ? " · já escolhido" : ""}
                        </span>
                      </span>
                      {!already && <Plus size={13} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {warning && (
          <p className="mt-2 text-[11.5px]" style={{ color: "rgba(255,200,120,0.85)" }}>
            {warning}
          </p>
        )}

        {/* prévia da matemática do dia — mesma função do motor (item 2) */}
        <div className="mt-3 border-t border-white/[0.07] pt-3">
          <div className="mb-2 flex items-baseline justify-between">
            <h3 className="meta text-[10.5px] uppercase tracking-[0.14em]">conta do dia</h3>
            <span className="meta tabular text-[11px]">
              75 vagas {selected.length > 0 ? `÷ ${selected.length}` : ""}
            </span>
          </div>

          {selected.length === 0 ? (
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 25].map((n) => (
                <div key={n} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5">
                  <p className="meta text-[10.5px]">{n} {n === 1 ? "artista" : "artistas"}</p>
                  <p className="tabular mt-0.5 text-[13px] text-white/75">
                    {n === 1 ? "75" : n === 2 ? "38 + 37" : "3 cada"}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <>
              <ul className="flex flex-wrap gap-1">
                {selected.slice(0, 12).map((artist, i) => (
                  <li
                    key={artist.id}
                    className="flex items-center gap-1.5 rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-1 text-[11.5px]"
                  >
                    <span className="tabular text-white/90">{quota[i]}</span>
                    <span className="max-w-[92px] truncate text-white/55">{artist.name}</span>
                  </li>
                ))}
                {selected.length > 12 && (
                  <li className="meta self-center text-[11px]">+{selected.length - 12}</li>
                )}
              </ul>
              <p className="meta mt-2 text-[11px] leading-relaxed">
                {75 % selected.length === 0
                  ? `divisão exata: ${Math.floor(75 / selected.length)} para cada um.`
                  : `sobram ${75 - Math.floor(75 / selected.length) * selected.length} vagas, que vão +1 para os primeiros da lista.`}
              </p>
            </>
          )}
        </div>

        {/* ação */}
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGenerate}
            disabled={selected.length === 0 || generating}
            className="btn-accent tap h-11 px-6 text-[13.5px] disabled:cursor-not-allowed"
          >
            {generating ? "gerando…" : "Gerar catálogo do dia"}
          </button>
          <span className="meta text-[11.5px]">
            {selected.length === 0 ? "escolha ao menos um artista" : "75 músicas, maioria inédita"}
          </span>
        </div>
      </section>

      {/* ---------------------------------------------------------------- coluna 2 */}
      <section className="glass flex min-h-0 flex-col p-4 sm:p-5">
        <header className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="display text-[15px]">Acervo de um toque</h2>
          <span className="meta text-[11px]">{results.length} artistas</span>
        </header>

        <ul className="scroll-fina -mx-1 max-h-[236px] min-h-[120px] overflow-y-auto px-1">
          {results.length === 0 && (
            <li className="px-1.5 py-2">
              {loading ? (
                <span className="meta text-[12px]">buscando…</span>
              ) : query.trim() ? (
                <span className="meta text-[12px]">
                  nada encontrado para “{query.trim()}”
                  {provider === "demo" ? " — no acervo de demonstração só existem 10 nomes" : ""}
                </span>
              ) : (
                <span className="meta text-[12px]">nenhum artista disponível</span>
              )}
            </li>
          )}
          {results.map((artist) => {
            const already = selectedIds.has(artist.id);
            const tracks = artist.provider === "demo" ? demoTracksFor(artist, 120) : [];
            const cover = artist.image ?? (tracks[0]?.cover || coverFor(artist.id));
            const genre = artist.genres?.[0] ?? "gênero n/d";
            return (
              <li key={artist.id}>
                <button
                  type="button"
                  onClick={() => add(artist)}
                  disabled={already || selected.length >= MAX}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-white/[0.07] disabled:cursor-default"
                >
                  <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md bg-white/10">
                    <img src={cover} alt="" className="h-full w-full object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] leading-tight">{artist.name}</span>
                    <span className="meta block truncate text-[11px] leading-tight">
                      {genre}
                      {artist.provider === "demo" ? " · demo" : ""}
                    </span>
                  </span>
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border transition ${
                      already
                        ? "border-white/10 text-white/30"
                        : "border-white/15 text-white/60 group-hover:border-white/35 group-hover:text-white"
                    }`}
                  >
                    {already ? <X size={11} /> : <Plus size={12} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {!loading && query.trim() !== "" && results.length === 0 && (
          <button
            type="button"
            onClick={() => onQuery("")}
            className="chip mt-2 self-start px-3 text-[12px] text-white/75 transition hover:border-white/25 hover:text-white"
          >
            limpar busca
          </button>
        )}

        <footer className="mt-auto border-t border-white/[0.07] pt-2.5">
          <p className="meta text-[11.5px] leading-relaxed">
            {selected.length === 0 ? (
              <>
                o dia tem <span className="tabular">75</span> vagas, repartidas entre os artistas
                escolhidos — a sobra vai para os primeiros da lista.
              </>
            ) : (
              <>
                <span className="tabular text-white/80">75</span> vagas entre{" "}
                <span className="tabular text-white/80">{selected.length}</span>{" "}
                {selected.length === 1 ? "artista" : "artistas"} —{" "}
                {distinct === 1
                  ? `${Math.floor(75 / selected.length)} para cada`
                  : `${Math.floor(75 / selected.length)} para a maioria, +1 para ${distinct - 1 > 0 ? distinct - 1 : 1}`}
                .
              </>
            )}
          </p>
        </footer>
      </section>
    </div>
  );
}
