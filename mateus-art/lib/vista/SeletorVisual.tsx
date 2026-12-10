/* Seletor de visual: só aparece para quem está com a sessão do painel.

   A troca é instantânea (classe no <html>) e fica gravada num cookie, então
   vale para as próximas páginas e para os próximos acessos deste navegador.
   O visitante comum nunca vê o seletor. */

"use client";

import { useState } from "react";

type Visual = "a" | "b";

export function SeletorVisual({ inicial }: { inicial: Visual }) {
  const [atual, setAtual] = useState<Visual>(inicial);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  async function trocar(v: Visual) {
    if (v === atual) return;
    setSalvando(true);
    setErro("");
    try {
      const r = await fetch("/api/painel/visual", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ visual: v }),
      });
      if (!r.ok) throw new Error(String(r.status));
      document.documentElement.dataset.visual = v;
      setAtual(v);
    } catch {
      setErro("não consegui trocar");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="seletor-visual">
      <span className="seletor-rot" aria-hidden="true">
        visual
      </span>
      <div className="seletor-par" role="group" aria-label="Escolher visual do site">
        <button
          type="button"
          className={`seletor-botao ${atual === "a" ? "ativo" : ""}`}
          aria-pressed={atual === "a"}
          onClick={() => trocar("a")}
          disabled={salvando}
          title="visual A — papel e tinta"
        >
          A <span>papel</span>
        </button>
        <button
          type="button"
          className={`seletor-botao ${atual === "b" ? "ativo" : ""}`}
          aria-pressed={atual === "b"}
          onClick={() => trocar("b")}
          disabled={salvando}
          title="visual B — colagem"
        >
          B <span>colagem</span>
        </button>
      </div>
      {erro ? <span className="seletor-erro">{erro}</span> : null}
    </div>
  );
}
