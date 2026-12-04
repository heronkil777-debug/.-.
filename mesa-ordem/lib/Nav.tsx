"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const ABAS_MESTRE = [
  { href: "/m", nome: "Mesa" },
  { href: "/m/combate", nome: "Combate" },
  { href: "/m/fichas", nome: "Fichas" },
  { href: "/m/npcs", nome: "NPCs" },
  { href: "/m/ameacas", nome: "Ameaças" },
  { href: "/m/handouts", nome: "Handouts" },
  { href: "/m/mapas", nome: "Mapas" },
];

const ABAS_JOGADOR = [
  { href: "/f", nome: "Minha ficha" },
  { href: "/f/dados", nome: "Dados" },
  { href: "/f/handouts", nome: "Handouts" },
];

export function Nav({ papel }: { papel: "mestre" | "jogador" }) {
  const caminho = usePathname();
  const router = useRouter();
  const abas = papel === "mestre" ? ABAS_MESTRE : ABAS_JOGADOR;

  async function sair() {
    await fetch("/api/sair", { method: "POST" });
    router.push("/entrar");
    router.refresh();
  }

  return (
    <header className="topo">
      <div className="topo-linha">
        <Link href={papel === "mestre" ? "/m" : "/f"} className="marca">
          <b>Mesa</b>
          <span>Ordem Paranormal</span>
        </Link>

        <nav className="abas">
          {abas.map((a) => {
            const ativo = a.href === "/m" || a.href === "/f" ? caminho === a.href : caminho.startsWith(a.href);
            return (
              <Link key={a.href} href={a.href} aria-current={ativo ? "page" : undefined}>
                {a.nome}
              </Link>
            );
          })}
        </nav>

        <button className="fantasma pequeno" onClick={sair} title="Sair desta mesa">
          sair
        </button>
      </div>
    </header>
  );
}
