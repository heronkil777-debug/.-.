"use client";

import { useState } from "react";

/** Mostra o código da mesa (e o de cada jogador) sem precisar sair da tela. */
export function CodigoDoMestre() {
  const [aberto, setAberto] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function abrir() {
    setAberto(true);
    if (codigo) return;
    setCarregando(true);
    try {
      const j = await fetch("/api/mesa").then((x) => x.json());
      setCodigo(j?.acervo?.campanha?.codigo_mestre ?? "");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <>
      <button className="pequeno" onClick={abrir}>
        código da mesa
      </button>

      {aberto ? (
        <div
          role="dialog"
          onClick={() => setAberto(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(27,26,23,0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 60,
            padding: "1rem",
          }}
        >
          <div
            className="cartao"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "26rem", width: "100%" }}
          >
            <h2 style={{ marginBottom: "0.5rem" }}>Códigos</h2>
            <p className="fraco" style={{ fontSize: "0.85rem" }}>
              O código do mestre abre o seu lado. O código de cada jogador abre só a ficha dele —
              é o que você manda no lugar de usuário e senha.
            </p>

            <div style={{ marginTop: "0.6rem" }}>
              <div className="minusculo">mestre</div>
              <div className="codigo-grande">{carregando ? "…" : codigo || "—"}</div>
            </div>

            <p className="fraco" style={{ fontSize: "0.8rem", marginTop: "0.6rem" }}>
              Os códigos dos jogadores ficam em <b>Fichas</b>: cada ficha tem o seu, com botão de
              copiar o link pronto para mandar no grupo.
            </p>

            <button className="principal" onClick={() => setAberto(false)} style={{ width: "100%", marginTop: "0.6rem" }}>
              fechar
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
