import Link from "next/link";
import { ATRIBUTOS } from "@/lib/types";

export const metadata = { title: "Método" };

const FAIXAS: Array<[string, string, React.ReactNode]> = [
  [
    "86 – 89",
    "92%",
    <>
      <strong>Especial.</strong> Vale comprar de novo, vale anotar.
    </>,
  ],
  [
    "83 – 85,9",
    "68%",
    <>
      <strong>Muito bom.</strong> Bom café, pouca nuance.
    </>,
  ],
  [
    "80 – 82,9",
    "44%",
    <>
      <strong>Bom.</strong> Base sólida, sem surpresa.
    </>,
  ],
  [
    "abaixo de 80",
    "22%",
    <>
      <strong>Fora de especialidade.</strong> Defeito perceptível na taça.
    </>,
  ],
];

export default function SobrePage() {
  return (
    <>
      <section className="capa" style={{ paddingBottom: "clamp(20px,3vw,36px)" }}>
        <div className="capa-fita">
          <span>
            método <b>· 01</b>
          </span>
          <span className="fita-linha" aria-hidden="true" />
          <span>escala SCA</span>
        </div>

        <span className="fantasma" aria-hidden="true">
          0–10
        </span>

        <h1 className="titulo" style={{ fontSize: "clamp(2.6rem,8.6vw,6.6rem)" }}>
          <span className="linha">
            <span style={{ "--i": 0 } as React.CSSProperties}>Como a nota</span>
          </span>
          <span className="linha">
            <span style={{ "--i": 1 } as React.CSSProperties}>
              é <span className="grifo">calculada</span>.
            </span>
          </span>
        </h1>

        <div className="capa-base">
          <p className="capa-lede" data-surgir>
            Uma nota só vale se outra pessoa chegar ao mesmo número. Por isso
            aqui não existe &ldquo;gostei&rdquo;: existe{" "}
            <strong>escala auditável</strong>.
          </p>
          <p className="manifesto" data-surgir>
            Cinco atributos. <em>Um número.</em> Nenhuma opinião solta.
          </p>
        </div>
      </section>

      <section className="bloco">
        <div className="cab" data-surgir>
          <h2>Cinco atributos</h2>
          <p className="cab-nota">0 a 10 cada · média × 10</p>
        </div>

        <div className="regua" data-surgir style={{ marginTop: 26 }}>
          {ATRIBUTOS.map(({ nome }, i) => (
            <div key={nome}>
              <h4>
                {String(i + 1).padStart(2, "0")} · {nome}
              </h4>
              <p>{DESCRICAO[nome]}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bloco">
        <div className="cab" data-surgir>
          <h2>Leitura da nota</h2>
          <p className="cab-nota">referência prática, não regra</p>
        </div>

        <div className="faixas" data-surgir style={{ marginTop: 18 }}>
          {FAIXAS.map(([faixa, largura, txt]) => (
            <div className="faixa" key={faixa}>
              <span className="rotulo">{faixa}</span>
              <span className="faixa-barra" style={{ width: largura }} />
              <span className="faixa-num">{txt}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="bloco">
        <div className="cab" data-surgir>
          <h2>Por que o preparo entra junto</h2>
        </div>

        <div style={{ marginTop: 22 }}>
          <p className="prosa" data-surgir>
            A mesma nota com ratio e método diferentes é{" "}
            <strong>outro café</strong>. Anotar dose, água, temperatura, tempo e
            moagem é o que permite repetir o resultado — ou provar que a
            diferença veio do grão, não da mão.
          </p>
          <p className="prosa" data-surgir>
            O banco guarda <code>total</code> e <code>ratio</code> como colunas
            geradas pelo Postgres. Não é o site que calcula: é o banco. Assim a
            conta nunca diverge entre a tela, a planilha e o que você lê aqui.
          </p>
          <p data-surgir style={{ marginTop: 34 }}>
            <Link href="/#provas" className="voltar">
              ← ver as provas
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}

const DESCRICAO: Record<string, string> = {
  Aroma: "o que se sente antes do primeiro gole",
  Acidez: "brilho — cítrico, málico ou lático",
  Corpo: "peso e textura na boca",
  Doçura: "açúcar percebido, sem aspereza",
  Final: "quanto tempo e como o sabor termina",
};
