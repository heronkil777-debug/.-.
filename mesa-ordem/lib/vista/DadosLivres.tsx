"use client";

import { useState } from "react";
import { mandar } from "../http";

type Resultado = {
  rotulo: string;
  total: number;
  detalhe: string;
  resultados?: number[];
  vale?: number;
};

/** Rolagem livre: o mestre escolhe quantos dados e de que tipo, toda hora. */
export function DadosLivres({ rotuloInicial = "Mestre" }: { rotuloInicial?: string }) {
  const [notacao, setNotacao] = useState("3d6");
  const [rotulo, setRotulo] = useState(rotuloInicial);
  const [historico, setHistorico] = useState<Resultado[]>([]);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);

  async function rolar(nota = notacao) {
    setErro("");
    setIndo(true);
    try {
      const r = await mandar<{ total: number; detalhe: string; rotulo: string }>("/api/rolar", "POST", {
        tipo: "livre",
        notacao: nota,
        rotulo,
      });
      setHistorico((h) => [{ rotulo: r.rotulo, total: r.total, detalhe: r.detalhe }, ...h].slice(0, 12));
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setIndo(false);
    }
  }

  const rapidos = ["1d20", "2d6", "3d6", "4d6", "8d6", "1d8", "1d10", "1d12"];

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}

      <div className="cartao">
        <div className="grade grade-2">
          <div className="campo">
            <label htmlFor="notacao">Dados (ex.: 3d6, 8d6+2, 1d20)</label>
            <input
              id="notacao"
              value={notacao}
              onChange={(e) => setNotacao(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void rolar();
              }}
            />
          </div>
          <div className="campo">
            <label htmlFor="quem">De quem</label>
            <input id="quem" value={rotulo} onChange={(e) => setRotulo(e.target.value)} />
          </div>
        </div>

        <div className="linha" style={{ marginBottom: "0.6rem" }}>
          {rapidos.map((n) => (
            <button key={n} className="pequeno" onClick={() => { setNotacao(n); void rolar(n); }}>
              {n}
            </button>
          ))}
        </div>

        <button className="principal" onClick={() => void rolar()} disabled={indo} style={{ width: "100%" }}>
          {indo ? "rolando…" : "rolar"}
        </button>
      </div>

      {historico.length ? (
        <div className="cartao" style={{ marginTop: "0.7rem" }}>
          <div className="cartao-titulo">
            <h2>Nesta sessão</h2>
          </div>
          {historico.map((r, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: "0.6rem",
                alignItems: "baseline",
                padding: "0.35rem 0",
                borderBottom: i < historico.length - 1 ? "1px solid var(--linha)" : "none",
              }}
            >
              <span className="total" style={{ fontSize: "1.4rem", fontWeight: 750, minWidth: "2.4rem" }}>
                {r.total}
              </span>
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: "0.86rem" }}>{r.rotulo}</b>
                <div className="fraco" style={{ fontSize: "0.76rem" }}>{r.detalhe}</div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="vazio" style={{ marginTop: "0.7rem" }}>
          Nenhuma rolagem ainda. Digite a notação ou clique num dado rápido.
        </div>
      )}
    </div>
  );
}
