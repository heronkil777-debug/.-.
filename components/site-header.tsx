import Link from "next/link";

export function SiteHeader({ ativo }: { ativo?: "provas" | "metodo" }) {
  return (
    <header className="topo">
      <Link href="/" className="topo-marca" aria-label="MESA, início">
        <span className="marca-selo" aria-hidden="true" />
        <span className="marca-txt">Caderno de degustação</span>
      </Link>

      <nav className="topo-nav" aria-label="Principal">
        <Link href="/" data-ativo={ativo === "provas" ? "true" : undefined}>
          Provas
        </Link>
        <Link href="/sobre" data-ativo={ativo === "metodo" ? "true" : undefined}>
          Método
        </Link>
      </nav>

      <Link href="/sobre" className="topo-acao">
        Como se pontua
      </Link>
    </header>
  );
}
