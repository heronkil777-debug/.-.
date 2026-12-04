import { exigirMestre } from "@/lib/sessao";
import { acervoDoMestre } from "@/lib/dados";
import { Casca } from "@/lib/vista/Casca";
import { Mapas } from "@/lib/vista/Mapa";

export const dynamic = "force-dynamic";

export default async function MapasDoMestre() {
  const campanha = await exigirMestre();
  const a = await acervoDoMestre(campanha.id);

  return (
    <Casca papel="mestre" titulo="Mapas">
      <Mapas mapas={a.mapas} noAr={a.mapaAtual ?? null} />
    </Casca>
  );
}
