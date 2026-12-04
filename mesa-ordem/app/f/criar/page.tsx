import { redirect } from "next/navigation";
import { lerPapel, campanhaDaMesa } from "@/lib/acesso";
import { Casca } from "@/lib/vista/Casca";
import { CriarFicha } from "@/lib/vista/CriarFicha";

export const dynamic = "force-dynamic";

export default async function PaginaCriarFicha() {
  const papel = await lerPapel();
  if (!papel) redirect("/entrar");
  if (papel.tipo === "mestre") redirect("/m");
  if (papel.tipo === "jogador") redirect("/f");
  const campanha = await campanhaDaMesa();
  if (!campanha) redirect("/entrar");

  return (
    <Casca papel="jogador" titulo="Criar minha ficha">
      <CriarFicha />
    </Casca>
  );
}
