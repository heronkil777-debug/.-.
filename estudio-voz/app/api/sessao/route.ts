import { NextResponse } from "next/server";
import { sessaoAtual } from "@/lib/servidor/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ logado: await sessaoAtual() });
}
