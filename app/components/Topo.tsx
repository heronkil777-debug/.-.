"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { negocio } from "@/lib/dados";

const PAGINAS = [
  { href: "/", label: "Início" },
  { href: "/cardapio", label: "Cardápio" },
  { href: "/sobre", label: "Sobre" },
  { href: "/locais", label: "Onde estamos" },
  { href: "/contato", label: "Contato" },
];

export function Topo() {
  const caminho = usePathname();

  return (
    <header className="topo">
      <div className="container topo__interior">
        <Link className="marca" href="/">
          <span className="marca__nome">{negocio.nome}</span>
          <span className="marca__chama">{negocio.assinatura}</span>
        </Link>

        <nav className="menu" aria-label="Páginas">
          {PAGINAS.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={caminho === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
          <Link className="btn btn--brasa menu__cta" href="/cardapio">
            Ver cardápio
          </Link>
        </nav>
      </div>
    </header>
  );
}
