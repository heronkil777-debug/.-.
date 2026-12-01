import Link from "next/link";

import { casa } from "@/lib/brasa";

export default function NaoEncontrada() {
  return (
    <main className="bloco">
      <div className="miolo">
        <p className="olho">página 404</p>
        <h1 className="bloco-titulo titulo">Essa não saiu da brasa</h1>
        <p className="bloco-intro">
          O endereço que você digitou não existe aqui. A brasa está em outro
          lugar.
        </p>
        <div className="acoes">
          <Link className="botao" href="/">
            voltar pra brasa
          </Link>
        </div>
        <p style={{ marginTop: "1.6rem", color: "var(--guardanapo-fraco)", fontSize: "0.9rem" }}>
          {casa.endereco} — {casa.bairro}, {casa.cidade}
        </p>
      </div>
    </main>
  );
}
