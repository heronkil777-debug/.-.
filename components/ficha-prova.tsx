import Link from "next/link";
import { BarrasAtributos } from "./barras-atributos";
import { formatarData, formatarNota, type Prova } from "@/lib/types";

export function FichaProva({ prova }: { prova: Prova }) {
  return (
    <li>
      <Link href={`/prova/${prova.id}`} className="ficha">
        <div className="ficha-topo">
          <div>
            <p className="ficha-origem">
              {prova.regiao} · {prova.estado}
            </p>
            <h3 className="ficha-nome">{prova.lote}</h3>
          </div>
          <div className="score">
            {formatarNota(prova.total)}
            <span>SCA</span>
          </div>
        </div>

        <BarrasAtributos valores={prova} />

        <div className="tags">
          <span className="tag">{prova.metodo}</span>
          <span className="tag neutra">{prova.variedade}</span>
          <span className="tag neutra">{formatarData(prova.data)}</span>
        </div>
      </Link>
    </li>
  );
}
