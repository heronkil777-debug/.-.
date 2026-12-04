import { subirArquivo, linkArquivo, apagarArquivo, BALDE } from "@/lib/servidor/supa";
import { lerPapel } from "@/lib/acesso";

/** Sobe retrato/handout/mapa para o balde privado e devolve um link assinado. */

const TIPOS = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

/** Aceita tanto "mesa/fotos/x.png" quanto "fotos/x.png". */
function semBalde(caminho: string): string {
  return caminho.startsWith(`${BALDE}/`) ? caminho.slice(BALDE.length + 1) : caminho;
}
const LIMITE = 12 * 1024 * 1024;

export async function POST(req: Request) {
  const papel = await lerPapel();
  if (!papel) return Response.json({ erro: "Entre com o seu código." }, { status: 401 });

  const forma = await req.formData().catch(() => null);
  const arquivo = forma?.get("arquivo");
  if (!(arquivo instanceof File)) {
    return Response.json({ erro: "Manda uma imagem." }, { status: 400 });
  }
  if (!TIPOS.has(arquivo.type)) {
    return Response.json({ erro: "Use PNG, JPG, WEBP ou GIF." }, { status: 400 });
  }
  if (arquivo.size > LIMITE) {
    return Response.json({ erro: "Imagem grande demais (máx. 12 MB)." }, { status: 400 });
  }

  const pasta = papel.tipo === "mestre" ? "fotos" : "jogadores";
  const extensao = arquivo.type.split("/")[1].replace("jpeg", "jpg");
  const nome = `${pasta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensao}`;

  await subirArquivo(nome, await arquivo.arrayBuffer(), arquivo.type);
  const link = await linkArquivo(nome);

  // guardamos "mesa/<nome>" — o balde + o caminho, do jeito que o Supabase lê
  return Response.json({ ok: true, caminho: `${BALDE}/${nome}`, link });
}

export async function DELETE(req: Request) {
  const papel = await lerPapel();
  if (papel?.tipo !== "mestre") return Response.json({ erro: "Só o mestre." }, { status: 403 });
  const caminho = new URL(req.url).searchParams.get("caminho");
  if (!caminho) return Response.json({ erro: "Falta o caminho." }, { status: 400 });
  await apagarArquivo(semBalde(caminho));
  return Response.json({ ok: true });
}

/** Renova o link de uma imagem guardada (o link assinado expira). */
export async function GET(req: Request) {
  const papel = await lerPapel();
  if (!papel) return Response.json({ erro: "Entre com o seu código." }, { status: 401 });
  const caminho = new URL(req.url).searchParams.get("caminho");
  if (!caminho) return Response.json({ erro: "Falta o caminho." }, { status: 400 });
  const link = await linkArquivo(semBalde(caminho));
  return Response.json({ link });
}
