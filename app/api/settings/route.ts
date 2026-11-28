import { NextResponse } from "next/server";

import { currentUser } from "../../../lib/session.ts";
import { persist } from "../../../lib/session.ts";
import { resolveConfig } from "../../../lib/rotation.ts";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  return NextResponse.json({ settings: user.settings, timezone: user.timezone });
}

/** Tela avançada: tamanho do catálogo, janela de inédita, % de repetição, vidro. */
export async function POST(request: Request) {
  const user = await currentUser();
  const body = (await request.json().catch(() => ({}))) as Partial<typeof user.settings> & {
    timezone?: string;
  };

  const next = { ...user.settings, ...body };
  try {
    resolveConfig({
      catalogSize: next.catalogSize,
      freshDays: next.freshDays,
      repeatPct: next.repeatPct,
      repeatFill: next.repeatFill,
    });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }

  user.settings = next;
  if (body.timezone) user.timezone = body.timezone;
  await persist(user);
  return NextResponse.json({ ok: true, settings: user.settings });
}
