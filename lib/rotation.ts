import type {
  ArtistShare,
  Catalog,
  CatalogEntry,
  CatalogReason,
  CatalogTrack,
  ResolvedConfig,
  RotationInput,
  TrackHistory,
} from "./types.ts";
import { DEFAULT_CONFIG } from "./types.ts";
import { daysBetween, mulberry32, seedFromDate, shuffleInPlace, splitQuota } from "./quota.ts";

export const DEFAULT_REPEAT_DAYS = 3;

/** Dias desde a última aparição; null quando a música nunca apareceu. */
function daysSince(history: TrackHistory | undefined, today: string): number | null {
  if (!history?.lastShown) return null;
  return Math.max(0, daysBetween(history.lastShown, today));
}

/** Favorita vencida: passou o intervalo definido (ou nunca apareceu). */
export function favoriteDue(history: TrackHistory, today: string): boolean {
  if (!history.favorite) return false;
  const since = daysSince(history, today);
  if (since === null) return true;
  const every = history.repeatEveryDays > 0 ? history.repeatEveryDays : DEFAULT_REPEAT_DAYS;
  return since >= every;
}

export function resolveConfig(partial?: Partial<ResolvedConfig>): ResolvedConfig {
  const config: ResolvedConfig = { ...DEFAULT_CONFIG, ...partial };
  if (!Number.isInteger(config.catalogSize) || config.catalogSize < 1) {
    throw new Error("catalogSize precisa ser inteiro >= 1");
  }
  if (config.repeatPct < 0 || config.repeatPct > 1) {
    throw new Error("repeatPct precisa estar entre 0 e 1");
  }
  if (!Number.isInteger(config.freshDays) || config.freshDays < 0) {
    throw new Error("freshDays precisa ser inteiro >= 0");
  }
  return config;
}

/** Quantas vagas de repetição deliberada o dia tem (10–15% por padrão). */
export function repeatBudget(config: ResolvedConfig): number {
  return Math.floor(config.catalogSize * config.repeatPct);
}

interface Candidate {
  track: CatalogTrack;
  history: TrackHistory | undefined;
  since: number | null;
}

interface Pick {
  candidate: Candidate;
  reason: CatalogReason;
}

const FRESH_REASONS: CatalogReason[] = ["FRESH_NEVER_SHOWN", "FRESH_REDISCOVERED"];

export function buildCatalog(input: RotationInput): Catalog {
  if (input.artists.length === 0) throw new Error("escolha pelo menos 1 artista");
  if (input.artists.length > 25) throw new Error("o máximo é 25 artistas");

  const config = resolveConfig(input.config);
  const today = input.today;
  const seed = input.seed ?? seedFromDate(today);
  const rand = mulberry32(seed);
  const notes: string[] = [];

  const target = config.catalogSize;
  const quotas = splitQuota(input.artists.length, target);
  const targetRepeats = repeatBudget(config);

  const shares: ArtistShare[] = input.artists.map((artist, i) => ({
    artistId: artist.id,
    artistName: artist.name,
    quota: quotas[i],
    quotaOriginal: quotas[i],
    delivered: 0,
    favoriteSlots: 0,
    freshSlots: 0,
    repeatSlots: 0,
    shortfall: 0,
    overflow: 0,
    poolSize: 0,
    freshPoolSize: 0,
  }));
  const shareOf = (artistId: string) => shares.find((s) => s.artistId === artistId)!;

  // ---------------------------------------------------------------- pools ----
  const freshPool = new Map<string, Candidate[]>();
  const seenPool = new Map<string, Candidate[]>();
  const favoritePool = new Map<string, Candidate[]>();
  const chosenByArtist = new Map<string, Pick[]>();
  const consumed = new Set<string>();

  input.artists.forEach((artist) => {
    const share = shareOf(artist.id);
    const raw = (input.tracksByArtist[artist.id] ?? []).filter((t) => t.artistId === artist.id);
    // dedup defensivo: a mesma música nunca entra duas vezes no dia
    const seenIds = new Set<string>();
    const pool: CatalogTrack[] = [];
    for (const track of raw) {
      if (seenIds.has(track.id)) continue;
      seenIds.add(track.id);
      pool.push(track);
    }
    share.poolSize = pool.length;

    const candidates: Candidate[] = pool.map((track) => ({
      track,
      history: input.history[track.id],
      since: daysSince(input.history[track.id], today),
    }));

    // inéditas: nunca vistas primeiro, redescobertas depois — embaralhadas DENTRO de
    // cada grupo com o seed do dia. Sem isso, um artista de discografia grande
    // devolveria sempre as mesmas primeiras faixas a cada janela de 14 dias.
    const never = shuffleInPlace(candidates.filter((c) => c.since === null), rand);
    const rediscovered = shuffleInPlace(
      candidates.filter((c) => c.since !== null && c.since > config.freshDays),
      rand,
    );
    const fresh = [...never, ...rediscovered];

    // vistas dentro da janela: as menos recentes primeiro (item 2 da spec)
    const seen = candidates
      .filter((c) => c.since !== null && c.since <= config.freshDays)
      .sort((a, b) => (b.since ?? 0) - (a.since ?? 0));

    // favoritas: vencidas primeiro; entre elas, a que esperou mais tempo
    const favorites = candidates
      .filter((c) => c.history?.favorite)
      .sort((a, b) => {
        const dueA = a.history ? favoriteDue(a.history, today) : false;
        const dueB = b.history ? favoriteDue(b.history, today) : false;
        if (dueA !== dueB) return dueA ? -1 : 1;
        return (b.since ?? Number.MAX_SAFE_INTEGER) - (a.since ?? Number.MAX_SAFE_INTEGER);
      });

    freshPool.set(artist.id, fresh);
    seenPool.set(artist.id, seen);
    favoritePool.set(artist.id, favorites);
    share.freshPoolSize = fresh.length;
    chosenByArtist.set(artist.id, []);
  });

  // -------------------------------------------------- 1. escolha por artista ----
  input.artists.forEach((artist) => {
    const share = shareOf(artist.id);
    const picks = chosenByArtist.get(artist.id)!;
    const favorites = favoritePool.get(artist.id) ?? [];
    const fresh = [...(freshPool.get(artist.id) ?? [])];
    const seen = [...(seenPool.get(artist.id) ?? [])];

    const take = (cand: Candidate, reason: CatalogReason) => {
      if (consumed.has(cand.track.id)) return;
      consumed.add(cand.track.id);
      picks.push({ candidate: cand, reason });
    };

    // 1a. favoritas vencidas entram SEMPRE — nem a cota do artista as barra
    for (const cand of favorites) {
      if (!cand.history || !favoriteDue(cand.history, today)) continue;
      if (picks.length >= share.quota) share.overflow += 1;
      take(cand, "FAVORITE_DUE");
    }

    // 1b. completa com inéditas
    for (const cand of fresh) {
      if (picks.length >= share.quota) break;
      take(cand, cand.since === null ? "FRESH_NEVER_SHOWN" : "FRESH_REDISCOVERED");
    }

    // 1c. pool inédito esgotado → repetição deliberada, menos recentes primeiro
    for (const cand of seen) {
      if (picks.length >= share.quota) break;
      take(cand, "REPEAT_DELIBERATE");
    }

    if (picks.length < share.quota) {
      share.shortfall = share.quota - picks.length;
      notes.push(
        `${artist.name}: só tem ${picks.length} música(s) para a cota de ${share.quota}`,
      );
    }
  });

  // ------------------------------------- 2. estouro por favoritas: tira a sobra ----
  const overBy = (artistId: string) => {
    const share = shareOf(artistId);
    return Math.max(0, chosenByArtist.get(artistId)!.length - share.quota);
  };
  let overshoot = input.artists.reduce((acc, a) => acc + overBy(a.id), 0);

  if (overshoot > 0) {
    // quem paga a conta é quem NÃO tem favorita, começando por quem tem menos
    const donors = [...input.artists].sort(
      (a, b) =>
        shareOf(a.id).favoriteSlots - shareOf(b.id).favoriteSlots ||
        chosenByArtist.get(b.id)!.length - chosenByArtist.get(a.id)!.length,
    );
    for (const artist of donors) {
      if (overshoot === 0) break;
      const share = shareOf(artist.id);
      const picks = chosenByArtist.get(artist.id)!;
      for (const reason of [...FRESH_REASONS, "REPEAT_DELIBERATE" as CatalogReason]) {
        if (overshoot === 0) break;
        const at = picks.findIndex((p) => p.reason === reason);
        if (at < 0 || picks.length <= 1) continue;
        const [removed] = picks.splice(at, 1);
        consumed.delete(removed.candidate.track.id);
        share.quota -= 1;
        overshoot -= 1;
        notes.push(
          `${artist.name}: uma música a menos para manter o total em ${target} (saiu "${removed.candidate.track.title}")`,
        );
        break;
      }
    }
  }

  // ------------------- 3. falta de pool: a sobra vai para os outros artistas ----
  const deficit = () =>
    input.artists.reduce((acc, a) => acc + shareOf(a.id).shortfall, 0);
  let missing = deficit();
  if (missing > 0) {
    const receivers = [...input.artists].sort(
      (a, b) => chosenByArtist.get(b.id)!.length - chosenByArtist.get(a.id)!.length,
    );
    for (const artist of receivers) {
      if (missing === 0) break;
      const share = shareOf(artist.id);
      if (share.shortfall > 0) continue; // quem já está devendo não recebe
      const picks = chosenByArtist.get(artist.id)!;
      const spare = [
        ...(freshPool.get(artist.id) ?? []),
        ...(seenPool.get(artist.id) ?? []),
      ];
      for (const cand of spare) {
        if (missing === 0) break;
        if (consumed.has(cand.track.id)) continue;
        consumed.add(cand.track.id);
        picks.push({
          candidate: cand,
          reason: cand.since === null ? "FRESH_NEVER_SHOWN" : cand.since > config.freshDays ? "FRESH_REDISCOVERED" : "REPEAT_DELIBERATE",
        });
        share.quota += 1;
        missing -= 1;
      }
    }
    // a sobra de quem devia foi redistribuída: recalcula o shortfall real
    for (const artist of input.artists) {
      const share = shareOf(artist.id);
      const picks = chosenByArtist.get(artist.id)!.length;
      share.shortfall = Math.max(0, share.quotaOriginal - picks);
    }
  }

  // ------------------------- 4. cota de repetição deliberada (10–15% do dia) ----
  const countRepeats = () =>
    input.artists.reduce(
      (acc, a) => acc + chosenByArtist.get(a.id)!.filter((p) => p.reason === "REPEAT_DELIBERATE").length,
      0,
    );

  if (config.repeatFill === "always") {
    let repeats = countRepeats();
    for (const artist of input.artists) {
      if (repeats >= targetRepeats) break;
      const picks = chosenByArtist.get(artist.id)!;
      const used = new Set(picks.map((p) => p.candidate.track.id));
      for (const cand of seenPool.get(artist.id) ?? []) {
        if (repeats >= targetRepeats) break;
        if (used.has(cand.track.id) || consumed.has(cand.track.id)) continue;
        // troca uma inédita por uma repetida — nunca troca favorita
        const at = picks.findIndex((p) => FRESH_REASONS.includes(p.reason));
        if (at < 0) break;
        consumed.delete(picks[at].candidate.track.id);
        consumed.add(cand.track.id);
        used.delete(picks[at].candidate.track.id);
        used.add(cand.track.id);
        picks[at] = { candidate: cand, reason: "REPEAT_DELIBERATE" };
        repeats += 1;
      }
    }
  }

  // ------------------------------------------- 5. entradas, ordem e estatística ----
  const entries: CatalogEntry[] = [];
  input.artists.forEach((artist) => {
    const share = shareOf(artist.id);
    for (const { candidate, reason } of chosenByArtist.get(artist.id) ?? []) {
      entries.push({
        ...candidate.track,
        artistName: candidate.track.artistName || artist.name,
        slot: 0,
        reason,
        daysSinceShown: candidate.since,
      });
      share.delivered += 1;
      if (reason === "FAVORITE_DUE") share.favoriteSlots += 1;
      else if (reason === "REPEAT_DELIBERATE") share.repeatSlots += 1;
      else share.freshSlots += 1;
    }
  });

  // a ordem final é só apresentação: o conteúdo já foi decidido por artista
  shuffleInPlace(entries, rand);
  entries.forEach((entry, i) => {
    entry.slot = i + 1;
  });

  const fresh = entries.filter((e) => FRESH_REASONS.includes(e.reason)).length;
  const favorites = entries.filter((e) => e.reason === "FAVORITE_DUE").length;
  const repeats = entries.length - fresh - favorites;
  const unfilled = Math.max(0, target - entries.length);

  if (entries.length > target) {
    notes.push(
      `o catálogo tem ${entries.length} músicas (alvo ${target}): favoritas não podem ser descartadas`,
    );
  }
  // o item 3 promete 85–90% de inéditas; só dá para cumprir quando o pool cobre isso.
  // Quando não cobre, o app não mente: avisa na tela com o número real.
  const freshFloor = 0.85;
  if (entries.length > 0 && fresh / entries.length < freshFloor) {
    notes.push(
      `só ${Math.round((fresh / entries.length) * 100)}% do catálogo é inédita (o alvo é 85–90%): a discografia escolhida não tem músicas suficientes para encher ${target} vagas sem repetir`,
    );
  }

  if (config.repeatFill === "when-short") {
    const seats = countRepeats();
    if (seats < targetRepeats) {
      notes.push(
        `${targetRepeats - seats} vaga(s) de repetição não usada(s): todo artista tinha inédita suficiente (repeatFill=when-short)`,
      );
    }
  }

  return {
    date: today,
    createdAt: new Date().toISOString(),
    seed,
    entries,
    shares,
    config,
    diagnostics: {
      total: entries.length,
      fresh,
      repeats,
      favorites,
      freshPct: entries.length === 0 ? 0 : Math.round((fresh / entries.length) * 1000) / 10,
      targetRepeats,
      unfilled,
      overflowed: entries.length > target,
      overflowTracks: entries.filter((e) => e.reason === "FAVORITE_DUE").map((e) => e.title),
      belowFreshFloor: entries.length > 0 && fresh / entries.length < freshFloor,
      notes,
    },
  };
}
