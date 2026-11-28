import Link from "next/link";
import { formatarNota, type Prova } from "@/lib/types";

/**
 * O altímetro do caderno.
 *
 * Não é enfeite: é o registro do melhor café da lista, lido como instrumento.
 * A régua vai de 74 a 90 — a faixa real destas provas — e a marca desce até a
 * nota. Se a lista filtrar, o altímetro acompanha, porque recebe a mesma
 * coleção. É a assinatura da página e só existe porque o número é real.
 */
const MIN = 74;
const MAX = 90;

export function Altimetro({ prova }: { prova: Prova }) {
  const altura = Math.max(
    0,
    Math.min(100, Math.round(((prova.total - MIN) / (MAX - MIN)) * 100))
  );

  /* a régua desce: nota alta fica em cima */
  const topo = 100 - altura;

  return (
    <aside className="altimetro" data-surgir="seco" aria-label="Melhor nota">
      <div className="altimetro-topo">
        <span>melhor da lista</span>
        <b>escala 74–90</b>
      </div>

      <div className="altimetro-corpo">
        <div className="altimetro-trilho">
          <span
            className="altimetro-marca"
            style={{ top: `${topo}%` }}
            aria-hidden="true"
          />
        </div>

        <div className="altimetro-valor">
          <span className="altimetro-num">
            {formatarNota(prova.total)}
            <small>pontos SCA</small>
          </span>
          <Link href={`/prova/${prova.id}`} className="altimetro-nome">
            {prova.lote}
          </Link>
          <span className="altimetro-meta">
            {prova.produtor}
            <br />
            {prova.metodo} · {prova.regiao}
          </span>
        </div>
      </div>

      <div className="altimetro-escala" aria-hidden="true">
        <span>90</span>
        <span>82</span>
        <span>74</span>
      </div>
    </aside>
  );
}
