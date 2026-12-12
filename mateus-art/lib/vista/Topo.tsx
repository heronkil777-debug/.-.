"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { IconeDiscord, IconeTikTok } from "./Icones";
import type { Perfil } from "../conteudo";

const PAGINAS = [
  { href: "/", nome: "Início" },
  { href: "/comissoes", nome: "Comissões" },
  { href: "/pacotes", nome: "Pacotes" },
  { href: "/montar", nome: "Montar pedido" },
  { href: "/portfolio", nome: "Portfólio" },
  { href: "/pagamento", nome: "Como pagar" },
  { href: "/contato", nome: "Contato" },
];

export function Topo({ perfil }: { perfil: Perfil }) {
  const caminho = usePathname();
  const [aberto, setAberto] = useState(false);

  // fecha o menu do celular ao trocar de página
  useEffect(() => setAberto(false), [caminho]);

  const inicial = (perfil.nome || "M").trim().charAt(0).toUpperCase();

  return (
    <header className="topo">
      <div className="faixa topo-interno">
        <Link className="marca" href="/">
          <span className="selo">
            {perfil.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={perfil.logo} alt="" />
            ) : (
              inicial
            )}
          </span>
          <span className="marca-nome">{perfil.nome || "Mateus"}</span>
        </Link>

        <nav className={`menu ${aberto ? "aberto" : ""}`} aria-label="Páginas">
          {PAGINAS.map((p) => (
            <Link key={p.href} href={p.href} aria-current={caminho === p.href ? "page" : undefined}>
              {p.nome}
            </Link>
          ))}
        </nav>

        <div className="sociais">
          {perfil.discord ? (
            <a className="social" href={perfil.discord} target="_blank" rel="noreferrer" title={`Discord: ${perfil.discordNome || "abrir"}`}>
              <IconeDiscord />
            </a>
          ) : null}
          {perfil.tiktok ? (
            <a className="social" href={perfil.tiktok} target="_blank" rel="noreferrer" title={`TikTok: ${perfil.tiktokNome || "abrir"}`}>
              <IconeTikTok />
            </a>
          ) : null}
        </div>

        <button
          className="botao-menu"
          aria-label={aberto ? "fechar menu" : "abrir menu"}
          aria-expanded={aberto}
          onClick={() => setAberto((v) => !v)}
        >
          {aberto ? "✕" : "☰"}
        </button>
      </div>
    </header>
  );
}
