"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { mandar } from "../http";
import { CLASSES } from "../regras";

/** O mestre cria a ficha só com nome e classe; o resto o jogador completa. */
export function NovaFicha() {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [jogador, setJogador] = useState("");
  const [classe, setClasse] = useState("combatente");
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);

  async function criar() {
    setIndo(true);
    setErro("");
    try {
      const r = await mandar<{ personagem: { id: string; codigo: string } }>(
        "/api/personagem",
        "POST",
        { nome: nome.trim() || "Novo agente", jogador, classe },
      );
      setAberto(false);
      setNome("");
      setJogador("");
      router.push(`/m/fichas/${r.personagem.id}`);
      router.refresh();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setIndo(false);
    }
  }

  if (!aberto) return <button className="principal" onClick={() => setAberto(true)}>nova ficha</button>;

  return (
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
      <div className="cartao" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "24rem", width: "100%" }}>
        <h2 style={{ marginBottom: "0.5rem" }}>Nova ficha</h2>
        {erro ? <div className="aviso erro">{erro}</div> : null}
        <div className="campo">
          <label htmlFor="nf-nome">Nome do personagem</label>
          <input id="nf-nome" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus />
        </div>
        <div className="campo">
          <label htmlFor="nf-jogador">Jogador</label>
          <input id="nf-jogador" value={jogador} onChange={(e) => setJogador(e.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="nf-classe">Classe</label>
          <select id="nf-classe" value={classe} onChange={(e) => setClasse(e.target.value)}>
            {Object.entries(CLASSES).map(([chave, c]) => (
              <option key={chave} value={chave}>
                {c.nome} — {c.resumo}
              </option>
            ))}
          </select>
        </div>
        <div className="linha">
          <button className="principal" onClick={criar} disabled={indo} style={{ flex: 1 }}>
            {indo ? "criando…" : "criar"}
          </button>
          <button onClick={() => setAberto(false)}>cancelar</button>
        </div>
      </div>
    </div>
  );
}
