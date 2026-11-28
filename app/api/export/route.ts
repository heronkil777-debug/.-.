import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { buildCsv, buildM3U8, buildManifest } from "../../../lib/export.ts";
import { todayIn } from "../../../lib/quota.ts";
import { currentUser } from "../../../lib/session.ts";
import * as spotify from "../../../lib/providers/spotify.ts";

export const dynamic = "force-dynamic";

/**
 * Export do catálogo — SEM áudio.
 *
 * format=manifest → JSON para o RiffSimp (nome + artista + URI/videoId)
 * format=m3u8     → playlist estendida
 * format=csv      → conferência da matemática
 * format=spotify  → playlist na conta (exige token OAuth do usuário)
 *
 * Nenhum modo baixa, converte ou redistribui arquivo de música.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const format = (url.searchParams.get("format") ?? "manifest") as
    | "manifest"
    | "m3u8"
    | "csv"
    | "spotify";
  const user = await currentUser();
  const today = todayIn(user.timezone);
  const catalog = user.catalogs[today];

  if (!catalog) {
    return NextResponse.json({ error: "nenhum catálogo gerado hoje" }, { status: 404 });
  }

  const slug = `vitrine-${catalog.date}`;

  if (format === "manifest") {
    return new NextResponse(JSON.stringify(buildManifest(catalog, slug), null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}.json"`,
      },
    });
  }

  if (format === "m3u8") {
    return new NextResponse(buildM3U8(catalog, slug), {
      headers: {
        "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}.m3u8"`,
      },
    });
  }

  if (format === "csv") {
    return new NextResponse(buildCsv(catalog), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}.csv"`,
      },
    });
  }

  // ---- Spotify: playlist de verdade na conta do usuário ----
  const jar = await cookies();
  const userToken = jar.get("spotify_token")?.value ?? null;
  if (!userToken) {
    return NextResponse.json(
      {
        error:
          "exportar para o Spotify exige login (OAuth). Use o manifest para o RiffSimp sem login.",
      },
      { status: 401 },
    );
  }

  const uris = catalog.entries.filter((e) => e.uri.startsWith("spotify:")).map((e) => e.uri);
  if (uris.length === 0) {
    return NextResponse.json(
      { error: "este catálogo não tem faixas do Spotify (provedor demo/YouTube)" },
      { status: 400 },
    );
  }

  const playlist = await spotify.createPlaylist(
    userToken,
    `Vitrine · ${catalog.date}`,
    uris,
    `${uris.length} faixas · gerado pelo Vitrine`,
  );

  return NextResponse.json({ ok: true, playlist, added: uris.length });
}
