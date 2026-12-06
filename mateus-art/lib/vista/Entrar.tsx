"use client";

import { useState } from "react";
import { IconeCadeado } from "./Icones";

export function Entrar() {
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setIndo(true);
    try {
      const r = await fetch("/api/painel/entrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senha }),
      });
      if (!r.ok) {
        const json = (await r.json()) as { erro?: string };
        throw new Error(json.erro || "senha errada");
      }
      window.location.reload();
    } catch (e) {
      setErro((e as Error).message);
      setIndo(false);
    }
  }

  return (
    <div className="cartao entrar-cartao">
      <div className="entrar-icone">
        <IconeCadeado tamanho={20} />
      </div>
      <h1 style={{ fontSize: "1.5rem" }}>Painel do artista</h1>
      <p className="fraco" style={{ fontSize: "0.9rem" }}>
        Só você entra aqui. É daqui que sai todo o conteúdo do site.
      </p>

      <form onSubmit={entrar}>
        <div className="campo">
          <label htmlFor="senha">senha</label>
          <input
            id="senha"
            type="password"
            value={senha}
            autoFocus
            autoComplete="current-password"
            onChange={(e) => setSenha(e.target.value)}
          />
        </div>
        {erro ? <div className="aviso erro">{erro}</div> : null}
        <button className="botao acento largo" disabled={indo || !senha}>
          {indo ? "entrando…" : "entrar"}
        </button>
      </form>
    </div>
  );
}
