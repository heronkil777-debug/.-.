import { NextResponse } from "next/server";
import { configurada } from "@/lib/servidor/supa";
import { existeDono, sessaoAtual } from "@/lib/servidor/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!configurada()) {
    return NextResponse.json({ configurada: false, logado: false, faltaSenha: false });
  }
  const [dono, logado] = await Promise.all([existeDono(), sessaoAtual()]);
  return NextResponse.json({
    configurada: true,
    logado,
    faltaSenha: !dono,
  });
}
