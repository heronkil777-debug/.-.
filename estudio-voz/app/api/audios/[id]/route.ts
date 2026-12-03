import { NextRequest, NextResponse } from "next/server";
import { sessaoAtual } from "@/lib/servidor/auth";
import { apagarArquivo, configurada, sql } from "@/lib/servidor/supa";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

async function autorizado() {
  return configurada() && (await sessaoAtual());
}

/** Manda para a lixeira (apagado_em = agora). */
export async function DELETE(req: NextRequest, { params }: Params) {
  if (!(await autorizado())) return new NextResponse("sem sessão", { status: 401 });
  const { id } = await params;
  const definitivo = req.nextUrl.searchParams.get("definitivo") === "1";

  const linhas = await sql<{ caminho: string | null; nome: string; voz_nome: string; tamanho: number }>(
    "audio",
    { colunas: "caminho,nome,voz_nome,tamanho", filtros: `id=eq.${encodeURIComponent(id)}` },
  );
  const a = linhas[0];
  if (!a) return new NextResponse("não existe", { status: 404 });

  if (!definitivo) {
    await sql("audio", {
      metodo: "PATCH",
      filtros: `id=eq.${encodeURIComponent(id)}`,
      colunas: "id",
      corpo: { apagado_em: new Date().toISOString() },
    });
    return NextResponse.json({ ok: true, lixeira: true });
  }

  // definitivo: guarda a trilha ANTES de apagar, depois apaga arquivo e linha
  await sql("exclusao", {
    metodo: "POST",
    colunas: "id",
    corpo: {
      audio_id: id,
      nome: a.nome,
      voz_nome: a.voz_nome,
      tamanho: a.tamanho,
      apagado_em: new Date().toISOString(),
    },
    prefer: "return=minimal",
  });
  if (a.caminho) await apagarArquivo(a.caminho);
  await sql("audio", { metodo: "DELETE", filtros: `id=eq.${encodeURIComponent(id)}`, colunas: "id" });
  return NextResponse.json({ ok: true, definitivo: true });
}

/** Restaura da lixeira. */
export async function PATCH(_req: NextRequest, { params }: Params) {
  if (!(await autorizado())) return new NextResponse("sem sessão", { status: 401 });
  const { id } = await params;
  await sql("audio", {
    metodo: "PATCH",
    filtros: `id=eq.${encodeURIComponent(id)}`,
    colunas: "id",
    corpo: { apagado_em: null },
  });
  return NextResponse.json({ ok: true });
}
