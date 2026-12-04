"use client";

import { useState } from "react";

/** O link pronto do jogador: é isso que o mestre manda no grupo. */
export function CodigoDoJogador({ codigo, nome }: { codigo: string; nome: string }) {
  const [copiado, setCopiado] = useState("");

  function link() {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/entrar?c=${codigo}`;
  }

  async function copiar(texto: string, marca: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(marca);
      setTimeout(() => setCopiado(""), 1600);
    } catch {
      setCopiado("falhou");
    }
  }

  return (
    <div style={{ marginTop: "0.55rem", borderTop: "1px solid var(--linha)", paddingTop: "0.5rem" }}>
      <div className="minusculo">código de {nome.split(" ")[0]}</div>
      <div className="linha" style={{ gap: "0.3rem", marginTop: "0.15rem" }}>
        <span className="codigo-grande" style={{ flex: 1, fontSize: "0.95rem" }}>{codigo}</span>
        <button className="pequeno" onClick={() => void copiar(codigo, "codigo")}>
          {copiado === "codigo" ? "copiado" : "copiar"}
        </button>
      </div>
      <button className="pequeno" style={{ marginTop: "0.3rem", width: "100%", justifyContent: "center" }} onClick={() => void copiar(link(), "link")}>
        {copiado === "link" ? "link copiado" : "copiar link pronto"}
      </button>
    </div>
  );
}
