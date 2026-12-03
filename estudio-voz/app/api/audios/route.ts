import { NextRequest, NextResponse } from "next/server";
import { sessaoAtual } from "@/lib/servidor/auth";
import { configurada, linkAssinado, sql, subirArquivo, upsert } from "@/lib/servidor/supa";
import type { AudioSalvo } from "@/lib/banco";

export const dynamic = "force-dynamic";

type Linha = {
  id: string;
  nome: string;
  voz_id: string | null;
  voz_nome: string;
  texto: string | null;
  duracao: number;
  tamanho: number;
  caminho: string | null;
  criado_em: string;
  apagado_em: string | null;
};

export async function GET() {
  if (!configurada() || !(await sessaoAtual())) {
    return new NextResponse("sem sessão", { status: 401 });
  }
  const linhas = await sql<Linha>("audio", {
    colunas:
      "id,nome,voz_id,voz_nome,texto,duracao,tamanho,caminho,criado_em,apagado_em",
    filtros: "order=criado_em.desc",
  });

  // assina os links em paralelo (7 dias); se um falhar, o áudio ainda aparece
  const audios = await Promise.all(
    linhas.map(async (l) => {
      let url: string | undefined;
      if (l.caminho) {
        try {
          url = await linkAssinado(l.caminho);
        } catch {
          url = undefined;
        }
      }
      return {
        id: l.id,
        nome: l.nome,
        vozSalvaId: l.voz_id ?? undefined,
        vozNome: l.voz_nome,
        texto: l.texto ?? "",
        duracao: l.duracao,
        criadoEm: l.criado_em,
        apagadoEm: l.apagado_em ?? undefined,
        temWav: false,
        url,
      };
    }),
  );

  return NextResponse.json({ audios });
}

/** Sobe o MP3 e grava a ficha. */
export async function POST(req: NextRequest) {
  if (!configurada() || !(await sessaoAtual())) {
    return new NextResponse("sem sessão", { status: 401 });
  }

  let meta: Omit<AudioSalvo, "wav">;
  let mp3: File | null = null;
  try {
    const form = await req.formData();
    meta = JSON.parse(String(form.get("meta") ?? "{}"));
    mp3 = form.get("mp3") as File | null;
  } catch {
    return new NextResponse("pedido inválido", { status: 400 });
  }
  if (!meta?.id || !meta?.nome) return new NextResponse("ficha inválida", { status: 400 });
  if (!mp3) return new NextResponse("faltou o mp3", { status: 400 });

  // 50 MB é o teto do balde; acima disso, guarda só no aparelho
  if (mp3.size > 50 * 1024 * 1024) {
    return new NextResponse("arquivo passa de 50 MB", { status: 413 });
  }

  const caminho = `${meta.id}.mp3`;
  await subirArquivo(caminho, await mp3.arrayBuffer(), "audio/mpeg");

  await upsert("audio", {
    id: meta.id,
    nome: meta.nome,
    voz_id: meta.vozSalvaId ?? null,
    voz_nome: meta.vozNome,
    texto: meta.texto?.slice(0, 20000) ?? null,
    duracao: meta.duracao ?? 0,
    tamanho: mp3.size,
    caminho,
    criado_em: meta.criadoEm ?? new Date().toISOString(),
    apagado_em: null,
  });

  return NextResponse.json({ ok: true, url: await linkAssinado(caminho) });
}
