import { NextResponse } from "next/server";

import { buildCatalog } from "../../../lib/rotation.ts";
import { loadPools } from "../../../lib/pools.ts";
import { todayIn } from "../../../lib/quota.ts";
import { commitCatalogToHistory } from "../../../lib/store.ts";
import { currentUser } from "../../../lib/session.ts";
import type { RotationArtist } from "../../../lib/types.ts";

export const dynamic = "force-dynamic";

/** GET: catálogo do dia já salvo. */
export async function GET() {
  const user = await currentUser();
  const today = todayIn(user.timezone);
  const catalog = user.catalogs[today] ?? null;

  // devolve o histórico das músicas que importam: as favoritas (todas) e as do
  // dia — é o que faz a estrela continuar acesa depois de recarregar a página
  const relevant = new Set<string>([
    ...(catalog?.entries.map((e) => e.id) ?? []),
    ...Object.values(user.history).filter((h) => h.favorite).map((h) => h.trackId),
  ]);
  const history = Object.fromEntries(
    [...relevant].flatMap((id) => (user.history[id] ? [[id, user.history[id]] as const] : [])),
  );

  return NextResponse.json({
    today,
    timezone: user.timezone,
    artists: user.artists,
    settings: user.settings,
    catalog,
    history,
    configured: {
      spotify: Boolean(process.env.SPOTIFY_CLIENT_ID),
      youtube: Boolean(process.env.YOUTUBE_API_KEY),
    },
  });
}

/**
 * POST: gera o catálogo (fecha a lista de artistas ou força "gerar agora").
 * Body: { artists?: RotationArtist[], force?: boolean }
 */
export async function POST(request: Request) {
  const user = await currentUser();
  const body = (await request.json().catch(() => ({}))) as {
    artists?: RotationArtist[];
    force?: boolean;
  };

  if (body.artists) {
    if (body.artists.length < 1 || body.artists.length > 25) {
      return NextResponse.json(
        { error: "escolha de 1 a 25 artistas" },
        { status: 400 },
      );
    }
    user.artists = body.artists;
  }

  if (user.artists.length === 0) {
    return NextResponse.json({ error: "nenhum artista escolhido" }, { status: 400 });
  }

  const today = todayIn(user.timezone);
  const existing = user.catalogs[today];

  // sem `force`, o catálogo do dia é estável: recarregar não troca as músicas
  if (existing && !body.force) {
    return NextResponse.json({ catalog: existing, today, reused: true });
  }

  const pools = await loadPools(user.artists);
  const catalog = buildCatalog({
    artists: user.artists,
    tracksByArtist: pools.tracksByArtist,
    history: user.history,
    today,
    config: {
      catalogSize: user.settings.catalogSize,
      freshDays: user.settings.freshDays,
      repeatPct: user.settings.repeatPct,
      repeatFill: user.settings.repeatFill,
    },
  });

  // o histórico só é gravado quando o catálogo passa a valer de fato
  commitCatalogToHistory(user, catalog);
  user.catalogs[today] = catalog;

  // guarda no máximo 60 dias para o arquivo não crescer sem limite
  const days = Object.keys(user.catalogs).sort().reverse();
  for (const old of days.slice(60)) delete user.catalogs[old];

  const { persist } = await import("../../../lib/session.ts");
  await persist(user);

  return NextResponse.json({
    catalog,
    today,
    usedDemo: pools.usedDemo,
    warnings: pools.warnings,
  });
}
