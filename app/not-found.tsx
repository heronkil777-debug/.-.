import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <main className="secao">
      <div className="container" style={{ maxWidth: 560, paddingTop: 40, paddingBottom: 60 }}>
        <p className="rotulo">Erro 404</p>
        <h1 style={{ fontSize: 40, fontWeight: 800, marginBottom: 12 }}>Essa página saiu do forno.</h1>
        <p style={{ color: "var(--farinha-fraca)", marginBottom: 26 }}>
          O endereço que você tentou abrir não existe. O cardápio, esse, está sempre quente.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link className="btn btn--brasa" href="/cardapio">
            Ver cardápio
          </Link>
          <Link className="btn btn--linha" href="/">
            Voltar ao início
          </Link>
        </div>
      </div>
    </main>
  );
}
