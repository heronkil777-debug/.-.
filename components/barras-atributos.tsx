import { ATRIBUTOS } from "@/lib/types";

type Props = {
  valores: {
    nota_aroma: number;
    nota_acidez: number;
    nota_corpo: number;
    nota_docura: number;
    nota_final: number;
  };
  compacto?: boolean;
};

export function BarrasAtributos({ valores }: Props) {
  return (
    <ul className="bars">
      {ATRIBUTOS.map(({ chave, nome }) => {
        const valor = Number(valores[chave]);
        return (
          <li key={chave}>
            <span>{nome}</span>
            <span className="track">
              <span
                className="fill"
                style={{ width: `${Math.max(4, valor * 10)}%` }}
              />
            </span>
            <b>{valor.toFixed(1).replace(".", ",")}</b>
          </li>
        );
      })}
    </ul>
  );
}
