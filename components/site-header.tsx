"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Cabeçalho com as sete seções do arquivo.
 *
 * Em tela larga as abas ficam visíveis. Em tela estreita elas entram numa
 * folha que abre pelo botão — e a folha é sólida, de papel, porque sobre ela
 * não passa conteúdo nenhum. O vidro fica nas pílulas, onde tem o que dobrar.
 */
const ABAS = [
  { href: "/", rotulo: "Provas", chave: "provas" },
  { href: "/ranking", rotulo: "Ranking", chave: "ranking" },
  { href: "/produtores", rotulo: "Produtores", chave: "produtores" },
  { href: "/metodos", rotulo: "Métodos", chave: "metodos" },
  { href: "/diario", rotulo: "Diário", chave: "diario" },
  { href: "/plano", rotulo: "Plano", chave: "plano" },
  { href: "/sobre", rotulo: "Método", chave: "sobre" },
];

function ativa(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/" || pathname.startsWith("/prova");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);
  const painel = useRef<HTMLDivElement>(null);

  /* fecha ao navegar e ao apertar Esc */
  useEffect(() => setAberto(false), [pathname]);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAberto(false);
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  return (
    <header className="topo" data-rolando="false">
      <Link href="/" className="topo-marca vidro" aria-label="MESA, início">
        <span className="marca-selo" aria-hidden="true" />
        <span>mesa</span>
      </Link>

      <nav className="topo-nav vidro" aria-label="Seções">
        {ABAS.map((aba) => (
          <Link
            key={aba.href}
            href={aba.href}
            data-ativo={ativa(pathname, aba.href) ? "true" : undefined}
          >
            {aba.rotulo}
          </Link>
        ))}
      </nav>

      <button
        type="button"
        className="topo-menu vidro"
        aria-expanded={aberto}
        aria-controls="menu-secoes"
        onClick={() => setAberto((v) => !v)}
      >
        <span aria-hidden="true">{aberto ? "×" : "≡"}</span>
        <span className="topo-menu-txt">Seções</span>
      </button>

      <Link href="/sobre" className="topo-acao">
        Como se pontua
      </Link>

      {aberto && (
        <div
          id="menu-secoes"
          className="menu-folha"
          ref={painel}
          role="dialog"
          aria-label="Seções do arquivo"
        >
          <p className="rotulo">navegar</p>
          <ul>
            {ABAS.map((aba) => (
              <li key={aba.href}>
                <Link
                  href={aba.href}
                  data-ativo={ativa(pathname, aba.href) ? "true" : undefined}
                >
                  {aba.rotulo}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
