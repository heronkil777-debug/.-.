import { NextResponse } from "next/server";
import { fecharSessao } from "@/lib/servidor/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  await fecharSessao();
  return NextResponse.json({ ok: true });
}
