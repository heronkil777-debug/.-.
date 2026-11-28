"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * O cabeçalho se marca sozinho.
 *
 * Antes cada página recebia uma prop `ativo`, e o layout não tem como saber a
 * rota. Lendo o pathname aqui, o item certo acende em qualquer página — e o
 * layout deixa de precisar repetir o componente dentro de cada página.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const emMetodo = pathname?.startsWith("/sobre") ?? false;
  const emProvas = !emMetodo;

  return (
    <header className="topo" data-rolando="false">
      <Link href="/" className="topo-marca vidro" aria-label="MESA, início">
        <span className="marca-selo" aria-hidden="true" />
        <span>mesa</span>
      </Link>

      <nav className="topo-nav vidro" aria-label="Principal">
        <Link href="/" data-ativo={emProvas ? "true" : undefined}>
          Provas
        </Link>
        <Link href="/sobre" data-ativo={emMetodo ? "true" : undefined}>
          Método
        </Link>
      </nav>

      <Link href="/sobre" className="topo-acao">
        Como se pontua
      </Link>
    </header>
  );
}
