"use client";

import { useEffect, useState } from "react";
import { pegar } from "../http";
import type { Acervo } from "../tipos";

/**
 * O grupo visto pelo jogador: só barras.
 *
 * Mostra nome, jogador, classe e NEX, com vida, esforço e sanidade de cada um.
 * Não é a ficha de ninguém: perícias, itens, história e retrato continuam
 * fechados. A ideia é a mesma do mapa: no meio da cena o grupo precisa ver o
 * mesmo quadro, sem o mestre virar locutor de número.
 */
export function Equipe({ eu }: { eu: string | null }) {
  const [equipe, setEquipe] = useState<Acervo["equipe"] | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let vivo = true;
    const carregar = () =>
      pegar<{ acervo: Acervo }>("/api/mesa")
        .then((r) => {
          if (vivo) {
            setEquipe(r.acervo.equipe ?? []);
            setErro("");
          }
        })
        .catch((e: Error) => vivo && setErro(e.message));
    void carregar();
    // mesma cadência do mapa: o número do colega se move durante a cena
    const relogio = setInterval(carregar, 8000);
    return () => {
      vivo = false;
      clearInterval(relogio);
    };
  }, []);

  if (erro) return <div className="aviso erro">{erro}</div>;
  if (!equipe) return <p className="fraco">abrindo o grupo…</p>;
  if (!equipe.length) return <div className="vazio">ninguém na mesa ainda</div>;

  return (
    <div className="lista">
      {equipe.map((x) => {
        const pctPv = Math.min(100, (x.pv / Math.max(1, x.pvMax)) * 100);
        const pctSan = Math.min(100, (x.san / Math.max(1, x.sanMax)) * 100);
        const pctPe = Math.min(100, (x.pe / Math.max(1, x.peMax)) * 100);
        const euMesmo = x.id === eu;
        const limite = x.san <= 0 || x.pv <= 0;
        return (
          <div className={`equipe-linha ${limite ? "limite" : ""}`} key={x.id}>
            <div className="equipe-quem">
              <b>
                {x.nome}
                {euMesmo ? <span className="etiqueta"> você</span> : null}
              </b>
              <span>
                {x.jogador || "sem jogador"} · {x.classe} · NEX {x.nex}%
              </span>
            </div>

            <div className="equipe-barras">
              <div className="equipe-barra">
                <span className="equipe-rotulo">PV</span>
                <div className="barra">
                  <i style={{ display: "block", height: 5, borderRadius: 3, background: pctPv < 30 ? "var(--amarelo)" : "var(--verde)", width: `${pctPv}%` }} />
                </div>
                <span className="equipe-num">
                  <b>{x.pv}</b>/{x.pvMax}
                </span>
              </div>
              <div className="equipe-barra">
                <span className="equipe-rotulo">PE</span>
                <div className="barra">
                  <i style={{ display: "block", height: 5, borderRadius: 3, background: "var(--azul)", width: `${pctPe}%` }} />
                </div>
                <span className="equipe-num">
                  <b>{x.pe}</b>/{x.peMax}
                </span>
              </div>
              <div className="equipe-barra">
                <span className="equipe-rotulo">SAN</span>
                <div className="barra">
                  <i style={{ display: "block", height: 5, borderRadius: 3, background: pctSan <= 0 ? "var(--vermelho)" : pctSan < 25 ? "var(--amarelo)" : "var(--verde)", width: `${pctSan}%` }} />
                </div>
                <span className="equipe-num">
                  <b>{x.san}</b>/{x.sanMax}
                </span>
              </div>
            </div>

            {limite ? (
              <div className="equipe-aviso">
                {x.pv <= 0 ? "caído" : "sanidade zerada"}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
