import { estaLogado } from "@/lib/sessao";
import { BALDE, configurado, subirArquivo, urlDaImagem } from "@/lib/servidor/supa";

/** Sobe uma imagem (arte do portfólio, foto, QR) e devolve o caminho guardado. */

const TIPOS = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const LIMITE = 15 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await estaLogado())) return Response.json({ erro: "Entre no painel." }, { status: 401 });
  if (!configurado) {
    return Response.json({ erro: "Banco não configurado (Supabase)." }, { status: 500 });
  }

  const forma = await req.formData().catch(() => null);
  const arquivo = forma?.get("arquivo");
  const pasta = String(forma?.get("pasta") ?? "artes").replace(/[^\w-]/g, "") || "artes";

  if (!(arquivo instanceof File)) return Response.json({ erro: "Manda uma imagem." }, { status: 400 });
  if (!TIPOS.has(arquivo.type)) return Response.json({ erro: "Use PNG, JPG, WEBP ou GIF." }, { status: 400 });
  if (arquivo.size > LIMITE) return Response.json({ erro: "Imagem grande demais (máx. 15 MB)." }, { status: 400 });

  const extensao = arquivo.type.split("/")[1].replace("jpeg", "jpg");
  const nome = `${pasta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensao}`;

  try {
    await subirArquivo(nome, await arquivo.arrayBuffer(), arquivo.type);
  } catch (e) {
    return Response.json(
      {
        erro: `Não consegui subir: ${(e as Error).message}. Confira se o balde "${BALDE}" existe no Supabase (veja banco/LEIA-ME-BANCO.txt).`,
      },
      { status: 500 },
    );
  }

  return Response.json({ ok: true, caminho: nome, url: urlDaImagem(nome) });
}
