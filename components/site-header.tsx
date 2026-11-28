import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="topo">
      <Link href="/" className="marca" aria-label="MESA, página inicial">
        MESA<span aria-hidden="true">·</span>
      </Link>
      <nav className="topo-nav" aria-label="Principal">
        <Link href="/">Provas</Link>
        <Link href="/sobre">Método</Link>
      </nav>
    </header>
  );
}
