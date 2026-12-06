import { lerConteudo } from "@/lib/dados";
import { GaleriaDeArtes } from "@/lib/vista/Galeria";
import { Surgir } from "@/lib/vista/Surgir";

export const dynamic = "force-dynamic";

export default async function Portfolio() {
  const { galeria } = await lerConteudo();

  return (
    <section className="secao">
      <div className="faixa">
        <Surgir>
          <div className="cabeca-pagina">
            <div className="minusculo">portfólio</div>
            <h1>Trabalhos</h1>
            <p className="fraco">
              Toque numa arte para ver maior. As imagens são do próprio Mateus e entram por aqui
              pelo painel.
            </p>
          </div>
        </Surgir>

        <Surgir atraso={80}>
          <GaleriaDeArtes artes={galeria} />
        </Surgir>
      </div>
    </section>
  );
}
