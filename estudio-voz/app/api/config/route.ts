import { NextRequest, NextResponse } from "next/server";
import { sessaoAtual } from "@/lib/servidor/auth";
import { configurada, sql, upsert } from "@/lib/servidor/supa";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!configurada() || !(await sessaoAtual())) {
    return new NextResponse("sem sessão", { status: 401 });
  }
  const chave = req.nextUrl.searchParams.get("chave") ?? "";
  if (!chave) return new NextResponse("falta a chave", { status: 400 });
  const linhas = await sql<{ valor: string | null }>("config", {
    colunas: "valor",
    filtros: `chave=eq.${encodeURIComponent(chave)}`,
  });
  return NextResponse.json({ valor: linhas[0]?.valor ?? null });
}

export async function POST(req: NextRequest) {
  if (!configurada() || !(await sessaoAtual())) {
    return new NextResponse("sem sessão", { status: 401 });
  }
  const { chave, valor } = (await req.json()) as { chave?: string; valor?: string };
  if (!chave) return new NextResponse("falta a chave", { status: 400 });
  await upsert("config", {
    chave,
    valor: valor ?? "",
    atualizado_em: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true });
}
