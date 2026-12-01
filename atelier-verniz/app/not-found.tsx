import Link from "next/link";

import { casa } from "@/lib/estudio";

export default function NaoEncontrada() {
  return (
    <main className="bloco">
      <div className="miolo">
        <p className="olho">404</p>
        <h1 className="titulo-bloco">Essa página não está na baia</h1>
        <p className="intro">
          O endereço que você abriu não existe. Os serviços, os preços e o
          formulário continuam na página principal.
        </p>
        <div className="acoes">
          <Link className="botao" href="/">
            voltar ao ateliê
          </Link>
        </div>
        <p style={{ marginTop: "1.4rem", fontSize: "0.88rem", color: "var(--perola-fraco)" }}>
          {casa.endereco} — {casa.bairro}, {casa.cidade}
        </p>
      </div>
    </main>
  );
}
