import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <section className="capa">
        <div className="capa-fita">
          <span>
            erro <b>404</b>
          </span>
          <span className="fita-linha" aria-hidden="true" />
          <span>ficha ausente</span>
        </div>

        <span className="fantasma" aria-hidden="true">
          404
        </span>

        <h1 className="titulo" style={{ fontSize: "clamp(2.4rem,8vw,6rem)" }}>
          <span className="linha">
            <span style={{ "--i": 0 } as React.CSSProperties}>
              Essa prova
            </span>
          </span>
          <span className="linha">
            <span style={{ "--i": 1 } as React.CSSProperties}>
              saiu da <span className="grifo">mesa</span>.
            </span>
          </span>
        </h1>

        <div className="capa-base">
          <div>
            <p className="capa-lede">
              O endereço aponta para uma ficha que não existe — ou que foi
              removida do caderno.
            </p>
            <div className="capa-botoes">
              <Link href="/" className="btn">
                Voltar para as provas
                <span className="seta" aria-hidden="true">
                  →
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
