import { lerConteudo } from "@/lib/dados";
import { GradeServicos } from "@/lib/vista/Comissoes";
import { Surgir } from "@/lib/vista/Surgir";

export const dynamic = "force-dynamic";

export default async function Comissoes() {
  const { categorias, servicos } = await lerConteudo();

  return (
    <section className="secao">
      <div className="faixa">
        <Surgir>
          <div className="cabeca-pagina">
            <div className="minusculo">catálogo</div>
            <h1>Comissões</h1>
            <p className="fraco">
              Passe o mouse (ou toque) para ver melhor. O botão <b>adicionar</b> leva a escolha
              para a montagem, onde o total aparece na hora.
            </p>
          </div>
        </Surgir>

        <Surgir atraso={80}>
          <GradeServicos categorias={categorias} servicos={servicos} iniciaisAdicionados={[]} />
        </Surgir>
      </div>
    </section>
  );
}
