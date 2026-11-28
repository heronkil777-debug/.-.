import test from "node:test";
import assert from "node:assert/strict";

import { splitQuota, daysBetween, addDays, todayIn, seedFromDate } from "../lib/quota.ts";
import { buildCatalog, repeatBudget, resolveConfig } from "../lib/rotation.ts";
import type { CatalogTrack, RotationArtist, TrackHistory } from "../lib/types.ts";

/**
 * Gerador de catálogo de teste: N músicas por artista, com ids estáveis.
 */
function makeTracks(artists: RotationArtist[], perArtist: number): Record<string, CatalogTrack[]> {
  const out: Record<string, CatalogTrack[]> = {};
  for (const artist of artists) {
    out[artist.id] = Array.from({ length: perArtist }, (_, i) => ({
      id: `${artist.id}-t${String(i + 1).padStart(3, "0")}`,
      artistId: artist.id,
      artistName: artist.name,
      title: `${artist.name} faixa ${i + 1}`,
      album: `${artist.name} álbum`,
      cover: null,
      durationMs: 180_000 + i * 1000,
      uri: `spotify:track:${artist.id}${i}`,
    }));
  }
  return out;
}

function makeArtists(n: number): RotationArtist[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `a${i + 1}`,
    name: `Artista ${i + 1}`,
    provider: "demo" as const,
  }));
}

/** Simula "o dia seguinte": marca no histórico tudo que apareceu hoje. */
function commit(
  history: Record<string, TrackHistory>,
  catalog: ReturnType<typeof buildCatalog>,
  date: string,
): Record<string, TrackHistory> {
  const next = { ...history };
  for (const entry of catalog.entries) {
    const prev = next[entry.id];
    next[entry.id] = {
      trackId: entry.id,
      artistId: entry.artistId,
      lastShown: date,
      timesShown: (prev?.timesShown ?? 0) + 1,
      favorite: prev?.favorite ?? false,
      repeatEveryDays: prev?.repeatEveryDays ?? 3,
    };
  }
  return next;
}

// ---------------------------------------------------------------- item 2 ----
test("1 artista recebe as 75", () => {
  assert.deepEqual(splitQuota(1, 75), [75]);
});

test("2 artistas recebem 38 e 37, nesta ordem", () => {
  assert.deepEqual(splitQuota(2, 75), [38, 37]);
});

test("25 artistas recebem 3 cada", () => {
  const q = splitQuota(25, 75);
  assert.equal(q.length, 25);
  assert.ok(q.every((n) => n === 3));
  assert.equal(q.reduce((a, b) => a + b, 0), 75);
});

test("a sobra sempre soma o total, para 1..25 artistas", () => {
  for (let n = 1; n <= 25; n += 1) {
    const q = splitQuota(n, 75);
    assert.equal(q.reduce((a, b) => a + b, 0), 75, `n=${n}`);
    const max = Math.max(...q);
    const min = Math.min(...q);
    assert.ok(max - min <= 1, `desbalanceado em n=${n}`);
  }
});

test("catálogo de 1 artista só traz músicas dele", () => {
  const artists = makeArtists(1);
  const catalog = buildCatalog({
    artists,
    tracksByArtist: makeTracks(artists, 200),
    history: {},
    today: "2026-11-28",
  });
  assert.equal(catalog.entries.length, 75);
  assert.ok(catalog.entries.every((e) => e.artistId === "a1"));
  assert.equal(new Set(catalog.entries.map((e) => e.id)).size, 75, "sem música duplicada no dia");
});

test("catálogo de 25 artistas traz exatamente 3 de cada", () => {
  const artists = makeArtists(25);
  const catalog = buildCatalog({
    artists,
    tracksByArtist: makeTracks(artists, 10),
    history: {},
    today: "2026-11-28",
  });
  assert.equal(catalog.entries.length, 75);
  for (const artist of artists) {
    const n = catalog.entries.filter((e) => e.artistId === artist.id).length;
    assert.equal(n, 3, `${artist.name} deveria ter 3`);
  }
});

// ------------------------------------------------------- motor de rotação ----
test("dia 0: 75 inéditas, nenhuma repetida", () => {
  const artists = makeArtists(3);
  const catalog = buildCatalog({
    artists,
    tracksByArtist: makeTracks(artists, 200),
    history: {},
    today: "2026-11-28",
  });
  assert.equal(catalog.entries.length, 75);
  assert.equal(catalog.diagnostics.repeats, 0);
  assert.equal(catalog.diagnostics.favorites, 0);
  assert.ok(catalog.entries.every((e) => e.reason === "FRESH_NEVER_SHOWN"));
});

test("dia 1: 75 novas de novo (histórico do dia 0 conta)", () => {
  const artists = makeArtists(3);
  const tracks = makeTracks(artists, 200);
  const day0 = buildCatalog({ artists, tracksByArtist: tracks, history: {}, today: "2026-11-28" });
  const history = commit({}, day0, "2026-11-28");
  const day1 = buildCatalog({ artists, tracksByArtist: tracks, history, today: "2026-11-29" });

  assert.equal(day1.entries.length, 75);
  const shownOnDay0 = new Set(day0.entries.map((e) => e.id));
  assert.equal(day1.entries.filter((e) => shownOnDay0.has(e.id)).length, 0);
});

test("dia 2 com pool apertado: 75 no total e 12% repetidas", () => {
  const artists = makeArtists(2);
  // pool de 100 por artista: 38+37 no dia 0, 38+37 no dia 1 → dia 2 precisa repetir
  const tracks = makeTracks(artists, 100);
  const day0 = buildCatalog({ artists, tracksByArtist: tracks, history: {}, today: "2026-11-28" });
  const h1 = commit({}, day0, "2026-11-28");
  const day1 = buildCatalog({ artists, tracksByArtist: tracks, history: h1, today: "2026-11-29" });
  const h2 = commit(h1, day1, "2026-11-29");
  const day2 = buildCatalog({ artists, tracksByArtist: tracks, history: h2, today: "2026-11-30" });

  assert.equal(day2.entries.length, 75, "total continua 75");
  assert.ok(day2.diagnostics.repeats > 0, "tem repetição deliberada");

  const seenBefore = new Set([...day0.entries, ...day1.entries].map((e) => e.id));
  const repeats = day2.entries.filter((e) => seenBefore.has(e.id));
  assert.ok(repeats.length >= 3, `esperava ~9 repetidas, veio ${repeats.length}`);
  assert.ok(
    repeats.every((e) => e.reason === "REPEAT_DELIBERATE"),
    "repetição só acontece por motivo declarado",
  );
  assert.ok(
    day2.entries.every((e) => e.daysSinceShown === null || e.daysSinceShown < 14 + 1),
    "nada voltou por janela de 14 dias neste cenário",
  );
});

test("repeatFill=always usa a cota de 10–15% mesmo com inéditas sobrando", () => {
  const artists = makeArtists(5);
  const tracks = makeTracks(artists, 300);
  const day0 = buildCatalog({ artists, tracksByArtist: tracks, history: {}, today: "2026-11-28" });
  const h1 = commit({}, day0, "2026-11-28");
  const day1 = buildCatalog({
    artists,
    tracksByArtist: tracks,
    history: h1,
    today: "2026-11-29",
    config: { repeatFill: "always" },
  });

  const target = repeatBudget(resolveConfig({ repeatFill: "always" }));
  assert.equal(target, 9);
  const repeats = day1.entries.filter((e) => e.reason === "REPEAT_DELIBERATE").length;
  assert.equal(repeats, target, "cota de repetição cheia");
  assert.equal(day1.entries.length, 75);
  assert.equal(day1.diagnostics.fresh, 66);
  assert.equal(day1.diagnostics.freshPct, 88);
});

test("música mostrada há mais de 14 dias volta a contar como inédita", () => {
  const artists = makeArtists(1);
  const tracks = makeTracks(artists, 80);
  const history: Record<string, TrackHistory> = {};
  // 60 músicas vistas há 20 dias (redescobertas), 20 nunca vistas
  tracks.a1.forEach((t, i) => {
    if (i < 60) {
      history[t.id] = {
        trackId: t.id,
        artistId: "a1",
        lastShown: "2026-11-08",
        timesShown: 1,
        favorite: false,
        repeatEveryDays: 3,
      };
    }
  });
  const catalog = buildCatalog({ artists, tracksByArtist: tracks, history, today: "2026-11-28" });
  assert.equal(catalog.entries.length, 75);
  // primeira passada: as 20 nunca vistas + 55 redescobertas fecham a cota de 75
  assert.equal(catalog.entries.filter((e) => e.reason === "FRESH_NEVER_SHOWN").length, 20);
  assert.equal(catalog.entries.filter((e) => e.reason === "FRESH_REDISCOVERED").length, 55);
  assert.equal(catalog.diagnostics.repeats, 0, "redescoberta não é repetição deliberada");
  assert.ok(
    catalog.entries.every((e) => e.daysSinceShown === null || e.daysSinceShown > 14),
  );

  // segunda passada: sobraram 5 redescobertas e nenhuma nunca vista, então o resto
  // tem de ser repetição — e o app AVISA que não dá para cumprir os 85% de inéditas
  const history2 = commit(history, catalog, "2026-11-28");
  const next = buildCatalog({ artists, tracksByArtist: tracks, history: history2, today: "2026-11-29" });
  assert.equal(next.entries.length, 75);
  assert.equal(next.entries.filter((e) => e.reason === "FRESH_NEVER_SHOWN").length, 0);
  assert.equal(next.entries.filter((e) => e.reason === "FRESH_REDISCOVERED").length, 5);
  assert.equal(next.diagnostics.repeats, 70, "o resto é repetição declarada");
  assert.equal(next.diagnostics.belowFreshFloor, true);
  assert.ok(
    next.diagnostics.notes.some((n) => n.includes("85–90%")),
    "o app explica por que não conseguiu entregar 85% de inéditas",
  );
});

// ------------------------------------------------------------- favoritas ----
test("favorita com intervalo 3 aparece no dia 3, 6 e 9 — e só nesses", () => {
  // simulação de verdade: o job roda todo dia e grava o histórico de cada aparição
  const artists = makeArtists(1);
  const tracks = makeTracks(artists, 300); // pool grande: a favorita só entra quando vence
  const favoriteId = tracks.a1[0].id;
  let history: Record<string, TrackHistory> = {
    [favoriteId]: {
      trackId: favoriteId,
      artistId: "a1",
      lastShown: "2026-11-25", // dia 0 do experimento
      timesShown: 1,
      favorite: true,
      repeatEveryDays: 3,
    },
  };

  const days: string[] = [];
  for (let i = 0; i < 11; i += 1) {
    const today = addDays("2026-11-25", i + 1); // 11-26 .. 12-06
    const catalog = buildCatalog({ artists, tracksByArtist: tracks, history, today });
    const entry = catalog.entries.find((e) => e.id === favoriteId);
    if (entry) {
      assert.equal(entry.reason, "FAVORITE_DUE", "só entra como favorita quando vence");
      days.push(today);
    }
    history = commit(history, catalog, today);
  }

  assert.deepEqual(days, ["2026-11-28", "2026-12-01", "2026-12-04"], "dias 3, 6 e 9 após 11-25");
});

test("favorita vencida tem prioridade mesmo com inédita sobrando", () => {
  const artists = makeArtists(1);
  const tracks = makeTracks(artists, 300);
  const favoriteId = tracks.a1[0].id;
  const history: Record<string, TrackHistory> = {
    [favoriteId]: {
      trackId: favoriteId,
      artistId: "a1",
      lastShown: "2026-11-28",
      timesShown: 4,
      favorite: true,
      repeatEveryDays: 2,
    },
  };
  // dias 4 e 5 após a última aparição: venceu, entra na frente de qualquer inédita
  const catalog = buildCatalog({
    artists,
    tracksByArtist: tracks,
    history,
    today: "2026-12-02",
  });
  const entry = catalog.entries.find((e) => e.id === favoriteId);
  assert.ok(entry, "não pode ser preterida por inédita");
  assert.equal(entry!.reason, "FAVORITE_DUE");
  assert.equal(entry!.daysSinceShown, 4);
});

test("favorita nunca fica de fora, mesmo estourando a cota do artista", () => {
  const artists = makeArtists(2); // cotas 38 / 37
  const tracks = makeTracks(artists, 200);
  const history: Record<string, TrackHistory> = {};
  // 5 favoritas de a1 todas vencidas + cota de 38 → a1 passaria de 38
  const favoriteIds = tracks.a1.slice(0, 5).map((t) => t.id);
  for (const id of favoriteIds) {
    history[id] = {
      trackId: id,
      artistId: "a1",
      lastShown: "2026-11-01", // 27 dias → vencida com folga
      timesShown: 2,
      favorite: true,
      repeatEveryDays: 7,
    };
  }
  // a1 com pool inédito apertado: só 35 inéditas para uma cota de 38
  const tight: Record<string, CatalogTrack[]> = {
    a1: tracks.a1.slice(0, 40), // 5 favoritas + 35 inéditas
    a2: tracks.a2,
  };
  const catalog = buildCatalog({ artists, tracksByArtist: tight, history, today: "2026-11-28" });

  const favs = catalog.entries.filter((e) => e.reason === "FAVORITE_DUE");
  assert.equal(favs.length, 5, "as 5 favoritas entraram");
  assert.ok(
    favoriteIds.every((id) => catalog.entries.some((e) => e.id === id)),
    "nenhuma favorita ficou de fora",
  );

  const a1Share = catalog.shares.find((s) => s.artistId === "a1")!;
  assert.equal(a1Share.quota, 38, "cota do artista preservada");
  assert.equal(a1Share.favoriteSlots, 5);
  assert.equal(a1Share.delivered, 38);
  assert.equal(a1Share.freshSlots, 33, "inéditas do artista caem para caber as favoritas");

  // a inédita perdida foi compensada no outro artista: total segue 75
  assert.equal(catalog.entries.length, 75);
  assert.equal(catalog.entries.filter((e) => e.artistId === "a2").length, 37);
});

test("duas favoritas do mesmo artista no mesmo dia: as duas entram", () => {
  const artists = makeArtists(3); // 25 cada
  const tracks = makeTracks(artists, 100);
  const history: Record<string, TrackHistory> = {};
  for (const track of tracks.a1.slice(0, 2)) {
    history[track.id] = {
      trackId: track.id,
      artistId: "a1",
      lastShown: "2026-11-20",
      timesShown: 1,
      favorite: true,
      repeatEveryDays: 3,
    };
  }
  const catalog = buildCatalog({ artists, tracksByArtist: tracks, history, today: "2026-11-28" });
  const a1 = catalog.entries.filter((e) => e.artistId === "a1");
  assert.equal(a1.length, 25);
  assert.equal(a1.filter((e) => e.reason === "FAVORITE_DUE").length, 2);
  assert.equal(catalog.entries.length, 75);
});

test("intervalo customizado de 1 dia aparece todo dia", () => {
  const artists = makeArtists(1);
  const tracks = makeTracks(artists, 300);
  const id = tracks.a1[0].id;
  const history: Record<string, TrackHistory> = {
    [id]: {
      trackId: id,
      artistId: "a1",
      lastShown: "2026-11-27",
      timesShown: 3,
      favorite: true,
      repeatEveryDays: 1,
    },
  };
  const catalog = buildCatalog({ artists, tracksByArtist: tracks, history, today: "2026-11-28" });
  const entry = catalog.entries.find((e) => e.id === id);
  assert.ok(entry, "com intervalo 1 aparece no dia seguinte");
  assert.equal(entry!.reason, "FAVORITE_DUE");
});

// ------------------------------------------------- faltou pool / redistribui ----
test("artista sem músicas suficientes redistribui a sobra", () => {
  const artists = makeArtists(2); // cotas 38 / 37
  const tracks = makeTracks(artists, 200);
  const short: Record<string, CatalogTrack[]> = { a1: tracks.a1.slice(0, 10), a2: tracks.a2 };
  const catalog = buildCatalog({ artists, tracksByArtist: short, history: {}, today: "2026-11-28" });

  const a1 = catalog.shares.find((s) => s.artistId === "a1")!;
  const a2 = catalog.shares.find((s) => s.artistId === "a2")!;
  assert.equal(a1.delivered, 10, "entrega o que existe");
  assert.equal(a2.delivered, 65, "o outro absorve as 28 vagas");
  assert.equal(catalog.entries.length, 75);
  assert.equal(a2.quota, 65, "a cota do outro cresce para manter o total");
});

test("artista sem pool é coberto pelo outro; sem pool nenhum o catálogo encolhe", () => {
  const artists = makeArtists(2);
  const tracks = makeTracks(artists, 200);

  // um vazio, outro cheio: as 38 vagas vão para quem tem música
  const half: Record<string, CatalogTrack[]> = { a1: [], a2: tracks.a2 };
  const covered = buildCatalog({ artists, tracksByArtist: half, history: {}, today: "2026-11-28" });
  assert.equal(covered.entries.length, 75);
  assert.equal(covered.entries.filter((e) => e.artistId === "a2").length, 75);
  assert.equal(covered.shares.find((s) => s.artistId === "a1")!.shortfall, 38);
  assert.equal(covered.shares.find((s) => s.artistId === "a2")!.quota, 75);

  // ninguém tem o suficiente: entrega o que existe e diz quanto faltou
  const scarce: Record<string, CatalogTrack[]> = { a1: tracks.a1.slice(0, 20), a2: tracks.a2.slice(0, 20) };
  const short = buildCatalog({ artists, tracksByArtist: scarce, history: {}, today: "2026-11-28" });
  assert.equal(short.entries.length, 40);
  assert.equal(short.diagnostics.unfilled, 35);
  assert.ok(short.diagnostics.notes.length > 0, "o app explica a falta em vez de fingir");
  assert.equal(new Set(short.entries.map((e) => e.id)).size, 40, "sem inventar música");
});

// ------------------------------------------------------------ determinismo ----
test("mesma data e mesmo seed geram o mesmo catálogo", () => {
  const artists = makeArtists(4);
  const tracks = makeTracks(artists, 150);
  const a = buildCatalog({ artists, tracksByArtist: tracks, history: {}, today: "2026-11-28" });
  const b = buildCatalog({ artists, tracksByArtist: tracks, history: {}, today: "2026-11-28" });
  assert.deepEqual(
    a.entries.map((e) => e.id),
    b.entries.map((e) => e.id),
  );
  assert.equal(seedFromDate("2026-11-28"), b.seed);
});

test("datas diferentes geram catálogos diferentes", () => {
  const artists = makeArtists(2);
  const tracks = makeTracks(artists, 300);
  const a = buildCatalog({ artists, tracksByArtist: tracks, history: {}, today: "2026-11-28" });
  const b = buildCatalog({ artists, tracksByArtist: tracks, history: {}, today: "2026-11-29" });
  const idsA = new Set(a.entries.map((e) => e.id));
  const overlap = b.entries.filter((e) => idsA.has(e.id)).length;
  assert.ok(overlap < 75, `esperava catálogos diferentes, ${overlap} iguais de 75`);
  assert.notEqual(
    a.entries.map((e) => e.id).join(","),
    b.entries.map((e) => e.id).join(","),
    "a ordem também muda",
  );
  assert.notEqual(a.seed, b.seed);
});

// ---------------------------------------------------------------- entradas ----
test("recusa lista vazia e mais de 25 artistas", () => {
  const tracks = makeTracks(makeArtists(26), 5);
  assert.throws(() => buildCatalog({ artists: [], tracksByArtist: tracks, history: {}, today: "2026-11-28" }));
  assert.throws(() =>
    buildCatalog({ artists: makeArtists(26), tracksByArtist: tracks, history: {}, today: "2026-11-28" }),
  );
});

test("recusa catálogo de tamanho inválido e porcentagem fora de 0..1", () => {
  assert.throws(() => resolveConfig({ catalogSize: 0 }));
  assert.throws(() => resolveConfig({ catalogSize: 7.5 }));
  assert.throws(() => resolveConfig({ repeatPct: 1.5 }));
});

test("tamanho configurável: 30 músicas em 4 artistas dá 8,8,7,7", () => {
  assert.deepEqual(splitQuota(4, 30), [8, 8, 7, 7]);
  const artists = makeArtists(4);
  const catalog = buildCatalog({
    artists,
    tracksByArtist: makeTracks(artists, 50),
    history: {},
    today: "2026-11-28",
    config: { catalogSize: 30 },
  });
  assert.equal(catalog.entries.length, 30);
});

// ---------------------------------------------------------------- utilidades ----
test("daysBetween e addDays batem", () => {
  assert.equal(daysBetween("2026-11-01", "2026-11-28"), 27);
  assert.equal(daysBetween("2026-11-28", "2026-11-01"), -27);
  assert.equal(addDays("2026-11-28", 3), "2026-12-01");
  assert.equal(addDays("2026-02-27", 2), "2026-03-01");
});

test("todayIn respeita o fuso", () => {
  const instant = new Date("2026-11-28T02:30:00Z");
  assert.equal(todayIn("America/Sao_Paulo", instant), "2026-11-27");
  assert.equal(todayIn("UTC", instant), "2026-11-28");
});
