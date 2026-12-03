import { NextRequest, NextResponse } from "next/server";
import {
  abrirSessao,
  conferirSenha,
  podeTentar,
  registrarTentativa,
} from "@/lib/servidor/auth";
import { configurada } from "@/lib/servidor/supa";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!configurada()) return new NextResponse("nuvem não configurada", { status: 503 });

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "desconhecido";

  if (!(await podeTentar(ip))) {
    return new NextResponse("muitas tentativas — espere 15 minutos", { status: 429 });
  }

  let senha = "";
  try {
    senha = String(((await req.json()) as { senha?: string }).senha ?? "");
  } catch {
    return new NextResponse("pedido inválido", { status: 400 });
  }
  if (!senha) return new NextResponse("senha vazia", { status: 400 });

  const ok = await conferirSenha(senha);
  await registrarTentativa(ip, ok);
  if (!ok) return new NextResponse("senha errada", { status: 401 });

  await abrirSessao();
  return NextResponse.json({ ok: true });
}
