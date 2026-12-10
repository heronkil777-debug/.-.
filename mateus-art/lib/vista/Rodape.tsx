import Link from "next/link";
import { IconeDiscord, IconeTikTok } from "./Icones";
import type { Perfil } from "../conteudo";

export function Rodape({ perfil }: { perfil: Perfil }) {
  return (
    <footer style={{ borderTop: "1px solid var(--linha)", marginTop: "2rem", padding: "1.6rem 0 2.2rem" }}>
      <div className="faixa linha entre" style={{ gap: "1rem" }}>
        <div>
          <div style={{ fontWeight: 700 }}>{perfil.nome || "Mateus"}</div>
          <div className="fraco" style={{ fontSize: "0.84rem" }}>
            {perfil.titulo || "Ilustrador de mangá e anime"}
          </div>
        </div>

        <div className="linha" style={{ gap: "0.4rem" }}>
          {perfil.discord ? (
            <a className="social" href={perfil.discord} target="_blank" rel="noreferrer" aria-label="Discord">
              <IconeDiscord />
            </a>
          ) : null}
          {perfil.tiktok ? (
            <a className="social" href={perfil.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok">
              <IconeTikTok />
            </a>
          ) : null}
          <Link className="botao claro pequeno" href="/montar">
            montar pedido
          </Link>
          <Link className="botao fantasma pequeno" href="/painel">
            painel
          </Link>
        </div>
      </div>
      <div className="faixa linha entre" style={{ marginTop: "1rem", gap: "0.6rem", flexWrap: "wrap" }}>
        <div className="fraco" style={{ fontSize: "0.76rem" }}>
          Os valores do site são uma sugestão inicial e podem mudar conforme a complexidade do pedido.
        </div>
        {/* atalho para o Mateus comparar as duas versões sem precisar da senha */}
        <div className="linha" style={{ gap: "0.35rem", flexWrap: "wrap" }}>
          <span className="fraco" style={{ fontSize: "0.7rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
            ver visual:
          </span>
          <Link className="botao fantasma pequeno" href="/visual/a">A · papel</Link>
          <Link className="botao fantasma pequeno" href="/visual/b">B · colagem</Link>
        </div>
      </div>
    </footer>
  );
}
