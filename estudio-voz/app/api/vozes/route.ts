import { NextRequest, NextResponse } from "next/server";
import { sessaoAtual } from "@/lib/servidor/auth";
import { configurada, sql, upsert } from "@/lib/servidor/supa";
import type { VozSalva } from "@/lib/banco";

export const dynamic = "force-dynamic";

type Linha = {
  id: string;
  nome: string;
  voz_base_id: string;
  timbre_id: string;
  ajustes: VozSalva["ajustes"];
  criado_em: string;
  atualizado_em: string;
};

function paraVoz(l: Linha): VozSalva {
  return {
    id: l.id,
    nome: l.nome,
    vozBaseId: l.voz_base_id,
    timbreId: l.timbre_id,
    ajustes: l.ajustes,
    criadaEm: l.criado_em,
  };
}

export async function GET() {
  if (!configurada() || !(await sessaoAtual())) {
    return new NextResponse("sem sessão", { status: 401 });
  }
  const linhas = await sql<Linha>("voz", {
    colunas: "id,nome,voz_base_id,timbre_id,ajustes,criado_em,atualizado_em",
    filtros: "order=criado_em.asc",
  });
  return NextResponse.json({ vozes: linhas.map(paraVoz) });
}

export async function POST(req: NextRequest) {
  if (!configurada() || !(await sessaoAtual())) {
    return new NextResponse("sem sessão", { status: 401 });
  }
  const v = (await req.json()) as VozSalva;
  if (!v?.id || !v?.nome) return new NextResponse("voz inválida", { status: 400 });
  await upsert("voz", {
    id: v.id,
    nome: v.nome,
    voz_base_id: v.vozBaseId,
    timbre_id: v.timbreId,
    ajustes: v.ajustes,
    criado_em: v.criadaEm,
    atualizado_em: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!configurada() || !(await sessaoAtual())) {
    return new NextResponse("sem sessão", { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return new NextResponse("falta id", { status: 400 });
  await sql("voz", { metodo: "DELETE", filtros: `id=eq.${encodeURIComponent(id)}`, colunas: "id" });
  return NextResponse.json({ ok: true });
}
