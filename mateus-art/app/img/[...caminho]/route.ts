import { configurado, linkPublico } from "@/lib/servidor/supa";

/**
 * Ponte para as imagens do balde: o navegador pede /img/artes/x.png e a rota
 * redireciona para o objeto público. Assim o endereço do banco não aparece no
 * HTML do site e dá para trocar de storage sem tocar nas telas.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ caminho: string[] }> },
) {
  const { caminho } = await params;
  if (!configurado) return new Response("banco não configurado", { status: 404 });
  return Response.redirect(linkPublico(caminho.join("/")), 307);
}
