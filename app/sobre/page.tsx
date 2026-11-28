import Link from "next/link";

export const metadata = { title: "Método" };

const ATRIBUTOS_TXT: Array<[string, string]> = [
  ["Aroma", "o que se sente antes do primeiro gole"],
  ["Acidez", "brilho — cítrico, málico ou lático"],
  ["Corpo", "peso e textura na boca"],
  ["Doçura", "açúcar percebido, sem aspereza"],
  ["Final", "quanto tempo e como o sabor termina"],
];

const FAIXAS: Array<[string, React.ReactNode]> = [
  [
    "86 – 89",
    <>
      <strong>Especial.</strong> Vale comprar de novo, vale anotar.
    </>,
  ],
  [
    "83 – 85,9",
    <>
      <strong>Muito bom.</strong> Bom café, pouca nuance.
    </>,
  ],
  [
    "80 – 82,9",
    <>
      <strong>Bom.</strong> Base sólida, sem surpresa.
    </>,
  ],
  [
    "abaixo de 80",
    <>
      <strong>Fora de especialidade.</strong> Defeito perceptível na taça.
    </>,
  ],
];

export default function SobrePage() {
  return (
    <>
      <section className="capa" style={{ paddingBottom: "clamp(20px,3vw,36px)" }}>
        <div className="capa-topo">
          <span>Método</span>
          <span className="ponto" aria-hidden="true" />
          <span>escala SCA</span>
        </div>
        <h1 className="titulo" style={{ fontSize: "clamp(2.8rem,8.5vw,6.4rem)" }}>
          Como a nota
          <br />
          <em>é calculada.</em>
        </h1>
        <div className="capa-base">
          <p className="capa-lede">
            Uma nota só vale se outra pessoa chegar ao mesmo número. Por isso
            aqui não existe &ldquo;gostei&rdquo;: existe{" "}
            <strong>escala auditável</strong>.
          </p>
        </div>
      </section>

      <section className="bloco">
        <div className="cab">
          <h2>Cinco atributos</h2>
          <p className="cab-nota">0 a 10 cada · média × 10</p>
        </div>
        <div className="atributos">
          {ATRIBUTOS_TXT.map(([nome, desc]) => (
            <div
              className="atr"
              key={nome}
              style={{ gridTemplateColumns: "minmax(84px,0.28fr) 1fr" }}
            >
              <span className="atr-nome" style={{ color: "var(--cream)" }}>
                {nome}
              </span>
              <span style={{ color: "var(--cream-dim)", fontSize: "0.95rem" }}>
                {desc}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="bloco">
        <div className="cab">
          <h2>Leitura da nota</h2>
          <p className="cab-nota">referência prática, não regra</p>
        </div>
        <div className="faixas">
          {FAIXAS.map(([faixa, txt]) => (
            <div className="faixa" key={faixa}>
              <span className="faixa-nota">{faixa}</span>
              <span className="faixa-txt">{txt}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="bloco">
        <div className="cab">
          <h2>Por que o preparo entra junto</h2>
        </div>
        <p className="prosa">
          A mesma nota com ratio e método diferentes é{" "}
          <strong>outro café</strong>. Anotar dose, água, temperatura, tempo e
          moagem é o que permite repetir o resultado — ou provar que a
          diferença veio do grão, não da mão.
        </p>
        <p className="prosa">
          O banco guarda <code>total</code> e <code>ratio</code> como colunas
          geradas pelo Postgres. Não é o site que calcula: é o banco. Assim a
          conta nunca diverge entre a tela, a planilha e o que você lê aqui.
        </p>
        <p style={{ marginTop: 34 }}>
          <Link href="/#provas" className="voltar" style={{ marginBottom: 0 }}>
            ← ver as provas
          </Link>
        </p>
      </section>
    </>
  );
}
