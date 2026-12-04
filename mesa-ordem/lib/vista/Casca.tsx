"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

const ABAS_MESTRE = [
  { href: "/m", nome: "Mesa" },
  { href: "/m/combate", nome: "Combate" },
  { href: "/m/fichas", nome: "Fichas" },
  { href: "/m/npcs", nome: "NPCs" },
  { href: "/m/ameacas", nome: "Ameaças" },
  { href: "/m/handouts", nome: "Handouts" },
  { href: "/m/mapas", nome: "Mapas" },
  { href: "/m/dados", nome: "Dados" },
];

const ABAS_JOGADOR = [
  { href: "/f", nome: "Minha ficha" },
  { href: "/f/grupo", nome: "Grupo" },
  { href: "/f/dados", nome: "Dados" },
  { href: "/f/handouts", nome: "Handouts" },
  { href: "/f/mapa", nome: "Mapa" },
];

/** Desenho da página inteira: topo com abas + conteúdo. */
export function Casca({
  papel,
  titulo,
  acoes,
  children,
}: {
  papel: "mestre" | "jogador";
  titulo?: string;
  acoes?: React.ReactNode;
  children: React.ReactNode;
}) {
  const caminho = usePathname();
  const abas = papel === "mestre" ? ABAS_MESTRE : ABAS_JOGADOR;

  async function sair() {
    await fetch("/api/sair", { method: "POST" });
    // não é só trocar de tela: sem isso a próxima pessoa a pegar este celular
    // continuaria vendo a ficha de quem saiu
    window.location.href = "/entrar";
  }

  return (
    <div className="app">
      <header className="topo">
        <div className="topo-linha">
          <Link href={papel === "mestre" ? "/m" : "/f"} className="marca">
            <b>Mesa</b>
            <span>Ordem Paranormal</span>
          </Link>

          <nav className="abas">
            {abas.map((a) => {
              const proprio = a.href === "/m" || a.href === "/f";
              const ativo = proprio ? caminho === a.href : caminho.startsWith(a.href);
              return (
                <Link key={a.href} href={a.href} aria-current={ativo ? "page" : undefined}>
                  {a.nome}
                </Link>
              );
            })}
          </nav>

          <button className="fantasma pequeno" onClick={sair} title="sair desta mesa">
            sair
          </button>
        </div>
      </header>

      <main className="conteudo">
        {titulo || acoes ? (
          <div className="entre linha" style={{ marginBottom: "0.8rem" }}>
            {titulo ? <h1>{titulo}</h1> : <span />}
            {acoes ? <div className="linha">{acoes}</div> : null}
          </div>
        ) : null}
        {children}
      </main>
    </div>
  );
}
