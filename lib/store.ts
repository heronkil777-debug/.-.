import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

import type { Catalog, RotationArtist, TrackHistory } from "./types.ts";

/**
 * Persistência.
 *
 * Padrão: arquivo JSON em `data/state.json` — zero infraestrutura, roda no seu
 * CachyOS com `npm run dev`.
 *
 * Em produção com Postgres: defina DATABASE_URL e rode `supabase/migrations/*.sql`
 * (já vêm no repositório). O formato dos registros é o mesmo, então a troca não
 * muda a lógica de rotação.
 *
 * O cache é invalidado pelo mtime do arquivo. Sem isso, cada módulo que importa
 * este arquivo (a página e a rota de API são bundles separados) guardaria para
 * sempre o snapshot que leu na primeira requisição — e o catálogo gerado pela
 * API sumiria da página. Foi exatamente esse o bug que apareceu no teste
 * ponta a ponta.
 */

export interface UserState {
  id: string;
  timezone: string;
  artists: RotationArtist[];
  history: Record<string, TrackHistory>;
  catalogs: Record<string, Catalog>;
  lastExportAt: string | null;
  settings: {
    catalogSize: number;
    freshDays: number;
    repeatPct: number;
    repeatFill: "when-short" | "always";
    reducedGlass: boolean;
  };
}

interface Database {
  version: 1;
  users: Record<string, UserState>;
}

const DATA_DIR = process.env.VITRINE_DATA_DIR ?? path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "state.json");

const DEFAULT_SETTINGS: UserState["settings"] = {
  catalogSize: 75,
  freshDays: 14,
  repeatPct: 0.12,
  repeatFill: "when-short",
  reducedGlass: false,
};

let cache: { mtimeMs: number; db: Database } | null = null;
let writing: Promise<void> = Promise.resolve();

async function fileMtime(): Promise<number> {
  try {
    return (await fs.stat(DATA_FILE)).mtimeMs;
  } catch {
    return 0; // arquivo ainda não existe
  }
}

async function load(): Promise<Database> {
  const mtimeMs = await fileMtime();
  if (cache && cache.mtimeMs === mtimeMs) return cache.db;

  let db: Database;
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    db = JSON.parse(raw) as Database;
    if (!db.users) db = { version: 1, users: {} };
  } catch {
    db = { version: 1, users: {} };
  }
  cache = { mtimeMs, db };
  return db;
}

/** Escrita atômica: grava em tmp e renomeia (nada de arquivo pela metade). */
async function persist(db: Database): Promise<void> {
  writing = writing.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = `${DATA_FILE}.${process.pid}.tmp`;
    await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
    await fs.rename(tmp, DATA_FILE);
    cache = { mtimeMs: await fileMtime(), db };
  });
  return writing;
}

export function newUserId(): string {
  return crypto.randomUUID();
}

export async function getUser(userId: string): Promise<UserState> {
  const db = await load();
  const existing = db.users[userId];
  if (existing) {
    existing.settings = { ...DEFAULT_SETTINGS, ...existing.settings };
    return existing;
  }

  const created: UserState = {
    id: userId,
    timezone: process.env.DEFAULT_TZ ?? "America/Sao_Paulo",
    artists: [],
    history: {},
    catalogs: {},
    lastExportAt: null,
    settings: { ...DEFAULT_SETTINGS },
  };
  db.users[userId] = created;
  // persiste na criação: senão o usuário só existiria na memória deste processo
  await persist(db);
  return created;
}

export async function saveUser(user: UserState): Promise<void> {
  const db = await load();
  db.users[user.id] = user;
  await persist(db);
}

export async function listUsers(): Promise<UserState[]> {
  const db = await load();
  return Object.values(db.users);
}

/**
 * Grava no histórico tudo que o catálogo mostrou. É o que faz a rotação
 * funcionar no dia seguinte — sem isso o app repetiria o mesmo catálogo.
 * Regerar o MESMO dia não conta como nova aparição.
 */
export function commitCatalogToHistory(user: UserState, catalog: Catalog): void {
  for (const entry of catalog.entries) {
    const prev = user.history[entry.id];
    const alreadyToday = prev?.lastShown === catalog.date;
    user.history[entry.id] = {
      trackId: entry.id,
      artistId: entry.artistId,
      lastShown: catalog.date,
      timesShown: alreadyToday ? (prev?.timesShown ?? 1) : (prev?.timesShown ?? 0) + 1,
      favorite: prev?.favorite ?? false,
      repeatEveryDays: prev?.repeatEveryDays ?? 3,
    };
  }
}

export async function setFavorite(
  user: UserState,
  track: { id: string; artistId: string },
  favorite: boolean,
  repeatEveryDays?: number,
): Promise<TrackHistory> {
  const prev = user.history[track.id];
  const record: TrackHistory = {
    trackId: track.id,
    artistId: track.artistId,
    lastShown: prev?.lastShown ?? null,
    timesShown: prev?.timesShown ?? 0,
    favorite,
    repeatEveryDays: repeatEveryDays ?? prev?.repeatEveryDays ?? 3,
  };
  user.history[track.id] = record;
  await saveUser(user);
  return record;
}
