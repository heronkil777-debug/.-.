"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
  { href: "/f/dados", nome: "Dados" },
  { href: "/f/handouts", nome: "Handouts" },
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
  const router = useRouter();
  const abas = papel === "mestre" ? ABAS_MESTRE : ABAS_JOGADOR;

  async function sair() {
    await fetch("/api/sair", { method: "POST" });
    router.push("/entrar");
    router.refresh();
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
