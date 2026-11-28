import Link from "next/link";

export const metadata = { title: "Método" };

export default function SobrePage() {
  return (
    <>
      <p className="eyebrow">Método</p>
      <h1 style={{ fontSize: "clamp(2rem,5vw,3.2rem)" }}>
        Como a nota <em>é calculada</em>.
      </h1>
      <p className="lede">
        Uma nota só vale se outra pessoa conseguir chegar ao mesmo número. Por
        isso aqui não existe &ldquo;gostei&rdquo;: existe escala auditável.
      </p>

      <section>
        <h2>Escala SCA</h2>
        <p className="h2note">
          Cinco atributos, cada um de 0 a 10. A média vira a nota de 0 a 100.
        </p>
        <div className="card">
          <ul className="bars" style={{ gap: 14 }}>
            {[
              ["Aroma", "o que se sente antes do primeiro gole"],
              ["Acidez", "brilho — cítrico, málico, lático"],
              ["Corpo", "peso e textura na boca"],
              ["Doçura", "ausência de amargor áspero, açúcar percebido"],
              ["Final", "quanto tempo e como o sabor termina"],
            ].map(([nome, desc]) => (
              <li key={nome} style={{ gridTemplateColumns: "80px 1fr" }}>
                <b style={{ textAlign: "left" }}>{nome}</b>
                <span>{desc}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2>Leitura da nota</h2>
        <p className="h2note">
          Referência prática — não é regra absoluta, é ponto de partida.
        </p>
        <div className="card">
          <table className="tabela">
            <thead>
              <tr>
                <th>faixa</th>
                <th>o que significa</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>86 – 89</td>
                <td>Especial. Vale comprar de novo, vale anotar.</td>
              </tr>
              <tr>
                <td>83 – 85,9</td>
                <td>Muito bom. Bom café, pouco nuance.</td>
              </tr>
              <tr>
                <td>80 – 82,9</td>
                <td>Bom. Base sólida, sem surpresa.</td>
              </tr>
              <tr>
                <td>abaixo de 80</td>
                <td>Fora de especialidade: defeito perceptível.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Por que registrar o preparo junto</h2>
        <p className="lede" style={{ fontSize: "0.92rem" }}>
          A mesma nota com ratio e método diferentes é outro café. Anotar dose,
          água, temperatura, tempo e moagem é o que permite repetir o resultado —
          ou provar que a diferença veio do grão, não da mão.
        </p>
        <p style={{ marginTop: 26 }}>
          <Link href="/" className="voltar" style={{ marginBottom: 0 }}>
            ← ver as provas
          </Link>
        </p>
      </section>
    </>
  );
}
