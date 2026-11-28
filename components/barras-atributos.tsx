import { ATRIBUTOS } from "@/lib/types";

type Props = {
  valores: {
    nota_aroma: number;
    nota_acidez: number;
    nota_corpo: number;
    nota_docura: number;
    nota_final: number;
  };
};

export function BarrasAtributos({ valores }: Props) {
  return (
    <div className="atributos">
      {ATRIBUTOS.map(({ chave, nome }, j) => {
        const valor = Number(valores[chave]);
        return (
          <div className="atr" key={chave}>
            <span className="atr-nome">{nome}</span>
            <span className="atr-trilho">
              <span
                className="atr-preenche"
                style={
                  {
                    width: `${Math.max(3, valor * 10)}%`,
                    "--j": j,
                  } as React.CSSProperties
                }
              />
            </span>
            <span className="atr-num">
              {valor.toFixed(1).replace(".", ",")}
            </span>
          </div>
        );
      })}
    </div>
  );
}
