"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import type { RotationArtist } from "../../lib/types.ts";
import { Search, X } from "./icons";

interface Props {
  selected: RotationArtist[];
  onChange: (artists: RotationArtist[]) => void;
  onGenerate: () => void;
  generating: boolean;
}

const MAX = 25;

/** Item 1: busca com debounce de 300ms, lista de 1 a 25, remover antes de gerar. */
export function ArtistPicker({ selected, onChange, onGenerate, generating }: Props) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RotationArtist[]>([]);
  const [provider, setProvider] = useState<string>("demo");
  const [warning, setWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [suggested, setSuggested] = useState<RotationArtist[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&limit=8`);
        const data = await res.json();
        setResults(data.artists ?? []);
        // a primeira leva (campo vazio) vira sugestão de um clique
        setSuggested((prev) => (prev.length === 0 ? (data.artists ?? []).slice(0, 6) : prev));
        setProvider(data.provider ?? "demo");
        setWarning(data.warning ?? null);
      } catch {
        setWarning("busca falhou");
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query]);

  const selectedIds = useMemo(() => new Set(selected.map((a) => a.id)), [selected]);

  function add(artist: RotationArtist) {
    if (selected.length >= MAX || selectedIds.has(artist.id)) return;
    onChange([...selected, artist]);
    setQuery("");
  }

  function remove(id: string) {
    onChange(selected.filter((a) => a.id !== id));
  }

  return (
    <section className="glass p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="display text-[19px]">Seus artistas</h2>
        <span className="meta tabular">
          {selected.length}/{MAX}
          <span className="ml-2 rounded-full bg-white/5 px-2 py-[2px] text-[10.5px] uppercase tracking-wide">
            fonte: {provider}
          </span>
        </span>
      </div>

      {selected.length === 0 && suggested.length > 0 && (
        <div className="mb-3">
          <p className="meta mb-2 text-[11px] uppercase tracking-[0.12em]">
            para ver funcionando agora — clique em um
          </p>
          <ul className="flex flex-wrap gap-2">
            {suggested.map((artist) => (
              <li key={artist.id}>
                <button
                  type="button"
                  onClick={() => add(artist)}
                  className="chip flex items-center gap-2 py-1 pl-1 pr-3 text-[13px] transition hover:border-white/25"
                >
                  <span className="grid h-6 w-6 place-items-center overflow-hidden rounded-full bg-white/10 text-[11px]">
                    {artist.image ? (
                      <img src={artist.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      artist.name.slice(0, 1)
                    )}
                  </span>
                  {artist.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40">
          <Search />
        </span>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="buscar artista…"
          aria-label="Buscar artista"
          className="h-11 w-full rounded-2xl border border-white/10 bg-black/25 pl-10 pr-3 text-[14px] outline-none transition focus:border-white/25"
        />
        {loading && <span className="meta absolute right-3 top-1/2 -translate-y-1/2">…</span>}

        {open && results.length > 0 && (
          <ul className="glass absolute left-0 right-0 top-12 z-20 max-h-72 overflow-auto p-1.5 scroll-fina">
            {results.map((artist) => {
              const already = selectedIds.has(artist.id);
              return (
                <li key={artist.id}>
                  <button
                    type="button"
                    onClick={() => add(artist)}
                    disabled={already || selected.length >= MAX}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/8 disabled:opacity-40"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-white/8 text-[12px] uppercase text-white/70">
                      {artist.image ? (
                        <img src={artist.image} alt="" className="h-full w-full object-cover" />
                      ) : (
                        artist.name.slice(0, 1)
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px]">{artist.name}</span>
                      <span className="meta block truncate">
                        {artist.genres && artist.genres.length > 0 ? artist.genres.join(" · ") : "gênero n/d"}
                        {already ? " · já escolhido" : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {warning && (
        <p className="meta mt-2 text-[11.5px] leading-relaxed" style={{ color: "rgba(255,200,120,0.85)" }}>
          {warning}
        </p>
      )}

      {selected.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {selected.map((artist, i) => (
            <li key={artist.id}>
              <span className="chip flex items-center gap-2 py-1 pl-1 pr-1 text-[13px]">
                <span className="tabular ml-1 text-[10.5px] text-white/45">{String(i + 1).padStart(2, "0")}</span>
                {artist.image ? (
                  <img src={artist.image} alt="" className="h-6 w-6 rounded-full object-cover" />
                ) : null}
                <span className="max-w-[140px] truncate">{artist.name}</span>
                <button
                  type="button"
                  onClick={() => remove(artist.id)}
                  aria-label={`Remover ${artist.name}`}
                  className="grid h-7 w-7 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"
                >
                  <X size={13} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onGenerate}
          disabled={selected.length === 0 || generating}
          className="btn-accent tap px-5 text-[14px] disabled:cursor-not-allowed"
        >
          {generating ? "gerando…" : "Gerar catálogo"}
        </button>
        <button
          type="button"
          onClick={onGenerate}
          disabled={selected.length === 0 || generating}
          className="tap rounded-full border border-white/10 px-4 text-[13px] text-white/75 hover:border-white/25 disabled:opacity-40"
          title="Regera o catálogo de hoje ignorando o já salvo"
        >
          gerar de novo
        </button>
      </div>
    </section>
  );
}
