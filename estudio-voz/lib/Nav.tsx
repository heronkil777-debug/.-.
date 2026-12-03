"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const itens = [
  { href: "/", rotulo: "Início", icone: "casa" },
  { href: "/estudio", rotulo: "Estúdio", icone: "onda" },
  { href: "/preview", rotulo: "Vozes", icone: "mic" },
  { href: "/historico", rotulo: "Histórico", icone: "lista" },
  { href: "/lixeira", rotulo: "Lixeira", icone: "lixo" },
] as const;

function Icone({ nome }: { nome: string }) {
  const comum = {
    width: "1.15rem",
    height: "1.15rem",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (nome) {
    case "casa":
      return (
        <svg {...comum}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.8V21h14V9.8" />
        </svg>
      );
    case "onda":
      return (
        <svg {...comum}>
          <path d="M2 12h2l2-6 3 12 3-16 3 20 2-8h5" />
        </svg>
      );
    case "mic":
      return (
        <svg {...comum}>
          <rect x="9" y="2.5" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0" />
          <path d="M12 18v3.5" />
        </svg>
      );
    case "lista":
      return (
        <svg {...comum}>
          <path d="M3 6h18M3 12h18M3 18h12" />
        </svg>
      );
    default:
      return (
        <svg {...comum}>
          <path d="M4 7h16l-1.5 13.5h-13z" />
          <path d="M9 7V4.5h6V7" />
        </svg>
      );
  }
}

export function Nav() {
  const caminho = usePathname();
  return (
    <nav className="rodape-nav" aria-label="Navegação principal">
      {itens.map((i) => (
        <Link key={i.href} href={i.href} data-ativo={caminho === i.href}>
          <Icone nome={i.icone} />
          <span>{i.rotulo}</span>
        </Link>
      ))}
    </nav>
  );
}
