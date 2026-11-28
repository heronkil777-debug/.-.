import test from "node:test";
import assert from "node:assert/strict";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Regressão do bug de cache.
 *
 * A página e a rota de API são bundles separados: cada um tem sua instância do
 * módulo do store. Se o cache em memória não for invalidado, o segundo processo
 * lógico continua lendo o primeiro snapshot para sempre — e o catálogo gerado
 * pela API "desaparece" da página.
 *
 * O teste simula exatamente isso: escreve no arquivo por fora do módulo e
 * confere que a próxima leitura enxerga a mudança.
 */

const dir = await fs.mkdtemp(path.join(os.tmpdir(), "vitrine-store-"));
process.env.VITRINE_DATA_DIR = dir;

const store = await import("../lib/store.ts");

test("usuário novo é criado e persistido em disco", async () => {
  const user = await store.getUser("u1");
  assert.equal(user.artists.length, 0);
  assert.equal(user.timezone, "America/Sao_Paulo"); // DEFAULT_TZ padrão
  const onDisk = JSON.parse(await fs.readFile(path.join(dir, "state.json"), "utf8"));
  assert.ok(onDisk.users.u1, "o usuário precisa existir no arquivo, não só na memória");
});

test("alteração externa no arquivo é vista na leitura seguinte (cache invalidado)", async () => {
  const file = path.join(dir, "state.json");
  const db = JSON.parse(await fs.readFile(file, "utf8"));
  db.users.u1.artists = [{ id: "demo-neon-lab", name: "Neon Lab", provider: "demo" }];
  // mtime tem resolução de ms em alguns FS: garante que muda
  await new Promise((r) => setTimeout(r, 8));
  await fs.writeFile(file, JSON.stringify(db, null, 2), "utf8");

  const again = await store.getUser("u1");
  assert.equal(again.artists.length, 1, "leitura velha em cache = catálogo invisível na página");
  assert.equal(again.artists[0].name, "Neon Lab");
});

test("saveUser grava e a próxima leitura confirma", async () => {
  const user = await store.getUser("u2");
  user.settings.catalogSize = 40;
  user.timezone = "Europe/Lisbon";
  await store.saveUser(user);

  const reread = await store.getUser("u2");
  assert.equal(reread.settings.catalogSize, 40);
  assert.equal(reread.timezone, "Europe/Lisbon");
});

test("listUsers devolve todo mundo que foi criado", async () => {
  const users = await store.listUsers();
  const ids = users.map((u) => u.id).sort();
  assert.deepEqual(ids, ["u1", "u2"]);
});

test("regerar o mesmo dia não conta aparição duas vezes no histórico", () => {
  const user = {
    id: "u3",
    timezone: "America/Sao_Paulo",
    artists: [],
    history: {} as Record<string, import("../lib/types.ts").TrackHistory>,
    catalogs: {},
    lastExportAt: null,
    settings: {
      catalogSize: 75,
      freshDays: 14,
      repeatPct: 0.12,
      repeatFill: "when-short" as const,
      reducedGlass: false,
    },
  };
  const entry = {
    id: "t1",
    artistId: "a1",
    artistName: "A",
    title: "x",
    album: "y",
    cover: null,
    durationMs: 1000,
    uri: "demo:t1",
    slot: 1,
    reason: "FRESH_NEVER_SHOWN" as const,
    daysSinceShown: null,
  };
  const catalog = {
    date: "2026-11-28",
    createdAt: "",
    seed: 1,
    entries: [entry],
    shares: [],
    config: { catalogSize: 75, freshDays: 14, repeatPct: 0.12, repeatFill: "when-short" as const },
    diagnostics: {
      total: 1,
      fresh: 1,
      repeats: 0,
      favorites: 0,
      freshPct: 100,
      targetRepeats: 9,
      unfilled: 0,
      overflowed: false,
      overflowTracks: [],
      belowFreshFloor: false,
      notes: [],
    },
  };

  store.commitCatalogToHistory(user, catalog);
  store.commitCatalogToHistory(user, catalog);
  assert.equal(user.history.t1.timesShown, 1, "duas gerações no mesmo dia = 1 aparição");

  store.commitCatalogToHistory(user, { ...catalog, date: "2026-11-29" });
  assert.equal(user.history.t1.timesShown, 2, "dia novo conta de novo");
  assert.equal(user.history.t1.lastShown, "2026-11-29");
});

test("favoritar preserva o histórico anterior e o intervalo customizado", async () => {
  const user = await store.getUser("u4");
  user.history["t9"] = {
    trackId: "t9",
    artistId: "a9",
    lastShown: "2026-11-20",
    timesShown: 4,
    favorite: false,
    repeatEveryDays: 3,
  };
  const record = await store.setFavorite(user, { id: "t9", artistId: "a9" }, true, 7);
  assert.equal(record.favorite, true);
  assert.equal(record.repeatEveryDays, 7);
  assert.equal(record.timesShown, 4, "favoritar não zera o histórico");
  assert.equal(record.lastShown, "2026-11-20");
});

test("cleanup", async () => {
  await fs.rm(dir, { recursive: true, force: true });
});
