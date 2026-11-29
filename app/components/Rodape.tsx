import Link from "next/link";

import { negocio } from "@/lib/dados";

export function Rodape() {
  const { endereco } = negocio;

  return (
    <footer className="rodape">
      <div className="container rodape__interior">
        <div>
          <p className="rodape__marca">{negocio.nome}</p>
          <p>
            {endereco.rua} — {endereco.bairro}
          </p>
          <p>
            {endereco.cidade} — {endereco.uf}
          </p>
          <p>Ter a dom, 18h — segunda fechado</p>
        </div>

        <nav className="rodape__links" aria-label="Rodapé">
          <Link href="/cardapio">Cardápio</Link>
          <Link href="/sobre">Sobre</Link>
          <Link href="/locais">Onde estamos</Link>
          <Link href="/contato">Contato</Link>
        </nav>

        <div>
          <p>Feito na hora, no forno a lenha.</p>
        </div>
      </div>
    </footer>
  );
}
