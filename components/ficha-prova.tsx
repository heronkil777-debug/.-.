import Link from "next/link";
import {
  ATRIBUTOS,
  formatarData,
  formatarNota,
  type Prova,
} from "@/lib/types";

export function FichaProva({ prova }: { prova: Prova }) {
  return (
    <li>
      <Link href={`/prova/${prova.id}`} className="prova">
        <div>
          <p className="prova-nome">{prova.lote}</p>
          <p className="prova-meta">
            <span className="met">{prova.metodo}</span>
            <span className="sep" aria-hidden="true" />
            <span>{prova.produtor}</span>
            <span className="sep" aria-hidden="true" />
            <span>
              {prova.regiao} · {prova.estado}
            </span>
            <span className="sep" aria-hidden="true" />
            <span>{prova.variedade}</span>
            <span className="sep" aria-hidden="true" />
            <span>{formatarData(prova.data)}</span>
          </p>
        </div>

        <div className="prova-nota">
          {formatarNota(prova.total)}
          <small>SCA</small>
        </div>

        <div className="prova-barras" aria-hidden="true">
          {ATRIBUTOS.map(({ chave }) => (
            <span key={chave}>
              <i style={{ width: `${Number(prova[chave]) * 10}%` }} />
            </span>
          ))}
        </div>
      </Link>
    </li>
  );
}
