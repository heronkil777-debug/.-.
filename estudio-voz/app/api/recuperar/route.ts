import { NextRequest, NextResponse } from "next/server";
import { abrirSessao, podeTentar, registrarTentativa, trocarSenhaComCodigo } from "@/lib/servidor/auth";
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

  let senhaNova = "";
  let codigo = "";
  try {
    const corpo = (await req.json()) as { senhaNova?: string; codigo?: string };
    senhaNova = String(corpo.senhaNova ?? "");
    codigo = String(corpo.codigo ?? "");
  } catch {
    return new NextResponse("pedido inválido", { status: 400 });
  }
  if (senhaNova.length < 6) {
    return new NextResponse("a senha precisa de pelo menos 6 caracteres", { status: 400 });
  }

  const novoCodigo = await trocarSenhaComCodigo(senhaNova, codigo);
  await registrarTentativa(ip, Boolean(novoCodigo));
  if (!novoCodigo) {
    return new NextResponse("código inválido ou já usado", { status: 401 });
  }

  await abrirSessao();
  return NextResponse.json({ ok: true, recuperacao: novoCodigo });
}
