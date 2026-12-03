import { NextRequest, NextResponse } from "next/server";
import { abrirSessao, criarDono, existeDono } from "@/lib/servidor/auth";
import { configurada } from "@/lib/servidor/supa";

export const dynamic = "force-dynamic";

/** Só funciona uma vez: no primeiro acesso, quando ainda não existe dono. */
export async function POST(req: NextRequest) {
  if (!configurada()) return new NextResponse("nuvem não configurada", { status: 503 });

  if (await existeDono()) {
    return new NextResponse("senha já criada", { status: 409 });
  }

  let senha = "";
  try {
    senha = String(((await req.json()) as { senha?: string }).senha ?? "");
  } catch {
    return new NextResponse("pedido inválido", { status: 400 });
  }
  if (senha.length < 6) {
    return new NextResponse("a senha precisa de pelo menos 6 caracteres", { status: 400 });
  }

  const recuperacao = await criarDono(senha);
  await abrirSessao();
  return NextResponse.json({ ok: true, recuperacao });
}
