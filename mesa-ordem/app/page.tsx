import { redirect } from "next/navigation";
import { lerPapel } from "@/lib/acesso";

export const dynamic = "force-dynamic";

/**
 * A porta de entrada: manda cada um para o lado que é dele.
 *
 * O redirecionamento acontece no servidor, antes de qualquer JavaScript. Assim
 * quem abre no celular com internet ruim não fica preso numa tela "abrindo…"
 * esperando o navegador baixar e executar o pacote.
 */
export default async function Raiz() {
  let papel = null;
  try {
    papel = await lerPapel();
  } catch {
    // banco fora do ar ou resposta estranha: a tela de entrada explica melhor que uma tela branca
    papel = null;
  }

  if (papel?.tipo === "mestre") redirect("/m");
  if (papel?.tipo === "jogador") redirect("/f");
  redirect("/entrar");
}
