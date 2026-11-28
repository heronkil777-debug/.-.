import { NextResponse } from "next/server";

import { currentUser } from "../../../lib/session.ts";
import { setFavorite } from "../../../lib/store.ts";

export const dynamic = "force-dynamic";

/**
 * Favoritar / desfavoritar. O intervalo (1, 2, 3, 7, 14 ou custom) é o que
 * define quando a música volta na vaga prioritária.
 */
export async function POST(request: Request) {
  const user = await currentUser();
  const body = (await request.json().catch(() => null)) as
    | { trackId: string; artistId: string; favorite: boolean; repeatEveryDays?: number }
    | null;

  if (!body?.trackId || !body?.artistId || typeof body.favorite !== "boolean") {
    return NextResponse.json({ error: "trackId, artistId e favorite são obrigatórios" }, { status: 400 });
  }

  if (body.repeatEveryDays !== undefined) {
    if (!Number.isInteger(body.repeatEveryDays) || body.repeatEveryDays < 1 || body.repeatEveryDays > 365) {
      return NextResponse.json({ error: "intervalo precisa ser inteiro entre 1 e 365 dias" }, { status: 400 });
    }
  }

  const record = await setFavorite(
    user,
    { id: body.trackId, artistId: body.artistId },
    body.favorite,
    body.repeatEveryDays,
  );

  return NextResponse.json({ ok: true, history: record });
}

/** Atualiza só o intervalo de uma favorita que já existe. */
export async function PATCH(request: Request) {
  const user = await currentUser();
  const body = (await request.json().catch(() => null)) as
    | { trackId: string; repeatEveryDays: number }
    | null;
  if (!body?.trackId || !Number.isInteger(body?.repeatEveryDays)) {
    return NextResponse.json({ error: "trackId e repeatEveryDays são obrigatórios" }, { status: 400 });
  }
  if (body.repeatEveryDays < 1 || body.repeatEveryDays > 365) {
    return NextResponse.json({ error: "intervalo precisa ser entre 1 e 365 dias" }, { status: 400 });
  }
  const existing = user.history[body.trackId];
  if (!existing) {
    return NextResponse.json({ error: "música não favoritada" }, { status: 404 });
  }
  existing.repeatEveryDays = body.repeatEveryDays;
  const { persist } = await import("../../../lib/session.ts");
  await persist(user);
  return NextResponse.json({ ok: true, history: existing });
}
