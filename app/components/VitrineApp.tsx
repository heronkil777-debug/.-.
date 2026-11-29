"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Catalog, CatalogEntry, RotationArtist, TrackHistory } from "../../lib/types.ts";
import { AmbientBackground } from "./AmbientBackground";
import { ArtistPicker } from "./ArtistPicker";
import { CatalogPanel } from "./CatalogPanel";
import { FavoritesView } from "./FavoritesView";
import { FavoritePopover } from "./FavoritePopover";
import { NowPlaying } from "./NowPlaying";
import { PlayerBar } from "./PlayerBar";
import { SettingsView } from "./SettingsView";
import { Sidebar, type Page } from "./Sidebar";
import { usePlayer } from "./usePlayer";

interface ApiCatalog {
  today: string;
  timezone: string;
  history?: Record<string, TrackHistory>;
  configured?: { spotify: boolean; youtube: boolean };
  artists: RotationArtist[];
  settings: {
    catalogSize: number;
    freshDays: number;
    repeatPct: number;
    repeatFill: "when-short" | "always";
    reducedGlass: boolean;
  };
  catalog: Catalog | null;
}

export function VitrineApp({ initial }: { initial: ApiCatalog }) {
  const [today, setToday] = useState(initial.today);
  const [artists, setArtists] = useState<RotationArtist[]>(initial.artists);
  const [catalog, setCatalog] = useState<Catalog | null>(initial.catalog);
  const [settings, setSettings] = useState(initial.settings);
  const [timezone, setTimezone] = useState(initial.timezone);
  const [history, setHistory] = useState<Record<string, TrackHistory>>(initial.history ?? {});
  const [configured, setConfigured] = useState(initial.configured ?? { spotify: false, youtube: false });
  const [page, setPage] = useState<Page>(initial.catalog ? "catalogo" : "inicio");
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [favTarget, setFavTarget] = useState<{ entry: CatalogEntry; current: number } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [reduced, setReduced] = useState(initial.settings.reducedGlass);
  // busca fica aqui (e não no ArtistPicker) porque a tela inicial mostra o
  // acervo de um toque na segunda coluna
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RotationArtist[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchProvider, setSearchProvider] = useState("demo");
  const listRef = useRef<HTMLDivElement | null>(null);

  const player = usePlayer({ catalog });
  const currentEntry = player.current;

  // O histórico vem do favoritar; para o estado inicial leio o próprio catálogo.
  useEffect(() => {
    document.documentElement.dataset.reducedGlass = reduced ? "true" : "false";
  }, [reduced]);

  // acervo de um toque: primeira leva sem digitar nada
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingSearch(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { cache: "no-store" });
        const data = (await res.json()) as { artists?: RotationArtist[]; provider?: string };
        if (cancelled) return;
        setResults(data.artists ?? []);
        setSearchProvider(data.provider ?? "demo");
      } catch {
        /* rede fora: mantém o que já estava na tela */
      } finally {
        if (!cancelled) setLoadingSearch(false);
      }
    }, query.trim().length === 0 ? 0 : 280);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/catalog", { cache: "no-store" });
    const data = (await res.json()) as ApiCatalog;
    setToday(data.today);
    setTimezone(data.timezone);
    setSettings(data.settings);
    setArtists(data.artists);
    setCatalog(data.catalog);
    if (data.history) setHistory(data.history);
    if (data.configured) setConfigured(data.configured);
    if (data.artists.length === 0) setPage("inicio");
  }, []);

  const generate = useCallback(
    async (force: boolean) => {
      setGenerating(true);
      setNotice(null);
      try {
        const res = await fetch("/api/catalog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ artists, force }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "falha ao gerar");
        setCatalog(data.catalog);
        setToday(data.today);
        setPage("catalogo");
        setHistory((h) => {
          const next = { ...h };
          for (const entry of (data.catalog as Catalog).entries) {
            next[entry.id] = next[entry.id] ?? {
              trackId: entry.id,
              artistId: entry.artistId,
              lastShown: data.today,
              timesShown: 1,
              favorite: false,
              repeatEveryDays: 3,
            };
          }
          return next;
        });
        if (data.warnings?.length) setNotice(data.warnings.join(" · "));
        else if (data.usedDemo) setNotice("catálogo gerado com o acervo de demonstração");
      } catch (error) {
        setNotice((error as Error).message);
      } finally {
        setGenerating(false);
      }
    },
    [artists],
  );

  async function favorite(entry: CatalogEntry, days: number) {
    setFavTarget(null);
    const res = await fetch("/api/favorite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        trackId: entry.id,
        artistId: entry.artistId,
        favorite: true,
        repeatEveryDays: days,
      }),
    });
    const data = await res.json();
    if (res.ok) setHistory((h) => ({ ...h, [entry.id]: data.history }));
  }

  async function unfavorite(entry: CatalogEntry) {
    const res = await fetch("/api/favorite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackId: entry.id, artistId: entry.artistId, favorite: false }),
    });
    const data = await res.json();
    if (res.ok) setHistory((h) => ({ ...h, [entry.id]: data.history }));
  }

  async function editInterval(trackId: string, artistId: string, current: number) {
    setFavTarget({
      entry: (catalog?.entries.find((e) => e.id === trackId) ?? {
        id: trackId,
        title: trackId,
        artistId,
      }) as CatalogEntry,
      current,
    });
  }

  const favCount = useMemo(
    () => Object.values(history).filter((h) => h.favorite).length,
    [history],
  );

  const cover = currentEntry?.cover ?? catalog?.entries[0]?.cover ?? null;

  // swipe no mini-player (celular) → troca de faixa
  useEffect(() => {
    const el = document.body;
    let startX = 0;
    let startY = 0;
    function down(e: TouchEvent) {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-swipe='player']")) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }
    function up(e: TouchEvent) {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        player.handlers.jump(dx < 0 ? 1 : -1);
      }
    }
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchend", up, { passive: true });
    return () => {
      el.removeEventListener("touchstart", down);
      el.removeEventListener("touchend", up);
    };
  }, [player.handlers]);

  const showPicker = page === "inicio" || !catalog;

  return (
    <>
      <AmbientBackground cover={cover} trackKey={currentEntry?.id ?? ""} />

      <div className="relative z-10 flex h-[100dvh] gap-3 p-3 pb-[calc(var(--player-h)+80px)] sm:pb-[108px]">
        <div className="hidden sm:block">
          <Sidebar page={page} onChange={setPage} favCount={favCount} variant="side" artistCount={artists.length} />
        </div>

        <main className="flex min-w-0 flex-1 flex-col gap-3 overflow-hidden">
          {notice && (
            <div className="glass glass-lite flex items-start gap-3 px-3 py-2">
              <p className="meta flex-1 text-[12px] leading-relaxed">{notice}</p>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-[11px] text-white/50 hover:text-white"
              >
                ok
              </button>
            </div>
          )}

          {showPicker && (
            <div className="scroll-fina min-h-0 flex-1 overflow-y-auto">
              <div className="mx-auto flex min-h-full w-full max-w-[1080px] flex-col pb-2">
                <header className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1 pt-1">
                  <div>
                    <p className="meta text-[10.5px] uppercase tracking-[0.18em]">vitrine</p>
                    <h1 className="display mt-1.5 text-[26px] leading-[1.06] sm:text-[32px]">
                      seu catálogo de hoje,
                      <br className="hidden sm:block" />{" "}
                      <span className="text-white/55">montado com quem você escolheu.</span>
                    </h1>
                  </div>
                  <p className="meta max-w-[34ch] text-[12px] leading-relaxed">
                    75 músicas por dia, a maioria inédita, algumas repetidas de propósito. As
                    favoritas voltam no intervalo que você definir.
                  </p>
                </header>

                <div className="flex flex-1 flex-col justify-center py-1">
                <ArtistPicker
                  selected={artists}
                  onChange={setArtists}
                  onGenerate={() => generate(Boolean(catalog))}
                  generating={generating}
                  results={results}
                  loading={loadingSearch}
                  provider={searchProvider}
                  query={query}
                  onQuery={setQuery}
                  open={searchOpen}
                  onOpen={setSearchOpen}
                />

                <section className="glass mt-3 grid gap-x-5 gap-y-2.5 p-4 sm:grid-cols-3 sm:p-4">
                  <p className="meta text-[10.5px] uppercase tracking-[0.14em] sm:col-span-3">
                    como o dia se monta
                  </p>
                  {[
                    ["85–90% inéditas", "nunca vistas ou vistas há mais de 14 dias"],
                    ["10–15% repetidas", "de propósito, para o catálogo não congelar"],
                    ["favorita garantida", "volta no intervalo marcado, mesmo acima da cota"],
                  ].map(([title, sub]) => (
                    <div key={title}>
                      <p className="text-[12.5px] text-white/90">{title}</p>
                      <p className="meta text-[11.5px] leading-snug">{sub}</p>
                    </div>
                  ))}
                </section>
                </div>

                {catalog && (
                  <button
                    type="button"
                    onClick={() => setPage("catalogo")}
                    className="meta mt-3 self-start px-1 text-[12px] underline decoration-white/25 underline-offset-4 hover:text-white"
                  >
                    voltar para o catálogo de hoje
                  </button>
                )}
              </div>
            </div>
          )}

          {!showPicker && page === "catalogo" && catalog && (
            <CatalogPanel
              catalog={catalog}
              history={history}
              today={today}
              playingIndex={player.state.index}
              playing={player.state.playing}
              scrollRef={listRef}
              onPlay={(index) => player.handlers.select(index)}
              onFavorite={(entry) =>
                setFavTarget({ entry, current: history[entry.id]?.repeatEveryDays ?? 3 })
              }
              onUnfavorite={unfavorite}
              onEditInterval={(entry) =>
                setFavTarget({ entry, current: history[entry.id]?.repeatEveryDays ?? 3 })
              }
              onRegenerate={() => generate(true)}
              generating={generating}
            />
          )}

          {!showPicker && page === "favoritos" && (
            <FavoritesView
              history={history}
              catalog={catalog}
              today={today}
              onEditInterval={editInterval}
            />
          )}

          {!showPicker && page === "perfil" && (
            <SettingsView
              settings={settings}
              timezone={timezone}
              configured={configured}
              onReducedGlass={setReduced}
              onClose={() => setPage(catalog ? "catalogo" : "inicio")}
              onSave={async (next) => {
                const res = await fetch("/api/settings", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(next),
                });
                if (res.ok) {
                  const data = await res.json();
                  setSettings(data.settings);
                  setTimezone(next.timezone);
                  await refresh();
                }
              }}
            />
          )}
        </main>
      </div>

      <div data-swipe="player">
        <PlayerBar
          entry={currentEntry}
          playing={player.state.playing}
          mode={player.state.mode}
          currentMs={player.state.currentMs}
          durationMs={player.state.durationMs}
          progress={player.progress}
          shuffle={player.state.shuffle}
          repeat={player.state.repeat}
          volume={player.state.volume}
          onToggle={player.handlers.toggle}
          onPrev={() => player.handlers.jump(-1)}
          onNext={() => player.handlers.jump(1)}
          onSeek={player.handlers.seek}
          onShuffle={player.handlers.toggleShuffle}
          onRepeat={player.handlers.toggleRepeat}
          onVolume={player.handlers.setVolume}
          onExpand={() => setExpanded(true)}
        />
      </div>

      <div className="sm:hidden">
        <Sidebar page={page} onChange={setPage} favCount={favCount} variant="bottom" />
      </div>

      {expanded && (
        <NowPlaying
          entry={currentEntry}
          playing={player.state.playing}
          currentMs={player.state.currentMs}
          durationMs={player.state.durationMs}
          progress={player.progress}
          isFavorite={Boolean(currentEntry && history[currentEntry.id]?.favorite)}
          onToggle={player.handlers.toggle}
          onPrev={() => player.handlers.jump(-1)}
          onNext={() => player.handlers.jump(1)}
          onSeek={player.handlers.seek}
          onFavorite={() =>
            currentEntry &&
            (history[currentEntry.id]?.favorite
              ? unfavorite(currentEntry)
              : setFavTarget({ entry: currentEntry, current: 3 }))
          }
          onClose={() => setExpanded(false)}
          embedUrl={
            currentEntry && (player.state.mode === "embed" || player.state.mode === "youtube")
              ? currentEntry.uri.startsWith("spotify:")
                ? `https://open.spotify.com/embed/track/${currentEntry.uri.split(":").pop()}`
                : `https://www.youtube.com/embed/${
                    currentEntry.uri.includes("youtu.be/")
                      ? currentEntry.uri.split("youtu.be/")[1].split("&")[0]
                      : ""
                  }?autoplay=1`
              : null
          }
        />
      )}

      {favTarget && (
        <FavoritePopover
          title={favTarget.entry.title}
          current={favTarget.current}
          onClose={() => setFavTarget(null)}
          onConfirm={(days) => favorite(favTarget.entry, days)}
        />
      )}
    </>
  );
}
