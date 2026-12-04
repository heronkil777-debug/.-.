"use client";

import { useEffect, useState } from "react";
import { mandar } from "../http";
import type { Handout, Personagem } from "../tipos";
import { useImagem, useLink } from "../tela";

/** Pistas e imagens: o grupo vê tudo numa tela; o segredo vai só para um. */
export function Handouts({
  handouts,
  personagens,
  mestre,
}: {
  handouts: Handout[];
  personagens: Personagem[];
  mestre: boolean;
}) {
  const [lista, setLista] = useState(handouts);
  const [erro, setErro] = useState("");
  const [aberto, setAberto] = useState<Handout | null>(null);
  const [novo, setNovo] = useState(false);
  const [nome, setNome] = useState("");
  const [para, setPara] = useState("");
  const [nota, setNota] = useState("");
  const [imagem, setImagem] = useState("");
  const { escolher, enviando } = useImagem();

  useEffect(() => setLista(handouts), [handouts]);

  /* Se o mestre mudar "quem vê" de um handout, o jogador não pode continuar
     com a imagem aberta na tela dele: fecha assim que a permissão cair. */
  useEffect(() => {
    if (mestre || !aberto) return;
    if (!handouts.some((h) => h.id === aberto.id)) setAberto(null);
  }, [handouts, aberto, mestre]);

  async function criar() {
    setErro("");
    try {
      const r = await mandar<{ linha: Handout }>("/api/cofre", "POST", {
        tabela: "handout",
        dados: { nome: nome || "Sem nome", nota, imagem, para_personagem: para || null },
      });
      setLista((a) => [...a, r.linha]);
      setNovo(false);
      setNome("");
      setNota("");
      setImagem("");
      setPara("");
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  async function mudarPara(h: Handout, valor: string) {
    try {
      const r = await mandar<{ linha: Handout }>("/api/cofre", "PATCH", {
        tabela: "handout",
        id: h.id,
        dados: { para_personagem: valor || null },
      });
      setLista((a) => a.map((x) => (x.id === h.id ? r.linha : x)));
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  async function apagar(h: Handout) {
    try {
      await mandar(`/api/cofre?tabela=handout&id=${h.id}`, "DELETE");
      setLista((a) => a.filter((x) => x.id !== h.id));
      setAberto(null);
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}

      {mestre ? (
        <div className="entre linha" style={{ marginBottom: "0.7rem" }}>
          <p className="fraco" style={{ fontSize: "0.85rem", margin: 0 }}>
            Clique numa imagem para mostrar na tela cheia. O segredo individual aparece só para o
            jogador escolhido.
          </p>
          <button className="principal" onClick={() => setNovo((v) => !v)}>
            {novo ? "fechar" : "+ handout"}
          </button>
        </div>
      ) : null}

      {novo ? (
        <div className="cartao" style={{ marginBottom: "0.7rem", borderColor: "var(--tinta)" }}>
          <div className="grade grade-2">
            <div className="campo">
              <label>Nome</label>
              <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Foto do quarto 12" />
            </div>
            <div className="campo">
              <label>Quem vê</label>
              <select value={para} onChange={(e) => setPara(e.target.value)}>
                <option value="">todo o grupo</option>
                {personagens.map((p) => (
                  <option key={p.id} value={p.id}>
                    só {p.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="campo">
              <label>Imagem</label>
              <div className="linha">
                <label className="botao pequeno" style={{ marginBottom: 0 }}>
                  {enviando ? "subindo…" : imagem ? "trocar imagem" : "escolher imagem"}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const up = await escolher(f);
                      if (up) setImagem(up.caminho);
                    }}
                  />
                </label>
                {imagem ? <span className="etiqueta verde">pronta</span> : null}
              </div>
            </div>
            <div className="campo">
              <label>Anotação do mestre</label>
              <input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="onde achei, o que revela…" />
            </div>
          </div>
          <button className="principal" onClick={criar} disabled={!imagem}>
            guardar handout
          </button>
        </div>
      ) : null}

      {lista.length === 0 ? (
        <div className="vazio">
          {mestre
            ? "Nenhum handout ainda. Use “+ handout” para guardar uma pista, uma foto ou um documento."
            : "O mestre ainda não liberou nenhum handout para você."}
        </div>
      ) : null}

      <div className="grade grade-3">
        {lista.map((h) => (
          <CartaoHandout
            key={h.id}
            h={h}
            personagens={personagens}
            mestre={mestre}
            aoAbrir={() => setAberto(h)}
            aoMudarPara={(v) => void mudarPara(h, v)}
            aoApagar={() => void apagar(h)}
          />
        ))}
      </div>

      {lista.length === 0 ? (
        <div className="vazio">
          {mestre
            ? "Nenhum handout. Suba a foto da pista, dê um nome e escolha se é do grupo ou de um jogador só."
            : "O mestre ainda não liberou nenhuma imagem para você."}
        </div>
      ) : null}

      {aberto ? <TelaCheia h={aberto} aoFechar={() => setAberto(null)} /> : null}
    </div>
  );
}

function CartaoHandout({
  h,
  personagens,
  mestre,
  aoAbrir,
  aoMudarPara,
  aoApagar,
}: {
  h: Handout;
  personagens: Personagem[];
  mestre: boolean;
  aoAbrir: () => void;
  aoMudarPara: (v: string) => void;
  aoApagar: () => void;
}) {
  const link = useLink(h.imagem);
  const dono = personagens.find((p) => p.id === h.para_personagem);

  return (
    <div className="cartao" style={{ padding: "0.5rem" }}>
      <button
        onClick={aoAbrir}
        style={{ padding: 0, border: "none", background: "none", display: "block", width: "100%", cursor: "zoom-in", overflow: "hidden" }}
        title="abrir na tela cheia"
      >
        {link ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={link}
            alt={h.nome}
            style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 6, display: "block" }}
          />
        ) : (
          <div
            style={{
              height: 150,
              borderRadius: 6,
              background: "var(--papel-fundo)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--tinta-fraca)",
              fontSize: "0.8rem",
            }}
          >
            sem imagem
          </div>
        )}
      </button>

      <div className="entre linha" style={{ marginTop: "0.4rem" }}>
        <b style={{ fontSize: "0.9rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {h.nome}
        </b>
        {dono ? <span className="etiqueta amarelo">só {dono.nome.split(" ")[0]}</span> : <span className="etiqueta">grupo</span>}
      </div>

      {h.nota ? <div className="fraco" style={{ fontSize: "0.76rem" }}>{h.nota}</div> : null}

      {mestre ? (
        <div className="linha" style={{ marginTop: "0.35rem" }}>
          <select
            value={h.para_personagem ?? ""}
            onChange={(e) => aoMudarPara(e.target.value)}
            style={{ fontSize: "0.76rem", flex: 1 }}
            aria-label="quem vê"
          >
            <option value="">todo o grupo</option>
            {personagens.map((p) => (
              <option key={p.id} value={p.id}>
                só {p.nome}
              </option>
            ))}
          </select>
          <button className="fantasma pequeno" onClick={aoApagar} title="apagar">
            ✕
          </button>
        </div>
      ) : null}
    </div>
  );
}

function TelaCheia({ h, aoFechar }: { h: Handout; aoFechar: () => void }) {
  const link = useLink(h.imagem);

  useEffect(() => {
    function tecla(e: KeyboardEvent) {
      if (e.key === "Escape") aoFechar();
    }
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aoFechar]);

  return (
    <div
      onClick={aoFechar}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(10,10,9,0.92)",
        zIndex: 80,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        cursor: "zoom-out",
      }}
    >
      {link ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={link} alt={h.nome} style={{ maxWidth: "100%", maxHeight: "85vh", borderRadius: 4 }} />
      ) : (
        <p style={{ color: "#fff" }}>imagem não carregou</p>
      )}
      <div style={{ color: "#fff", marginTop: "0.6rem", fontSize: "0.9rem", opacity: 0.8 }}>
        {h.nome} · clique para fechar
      </div>
    </div>
  );
}
