"use client";

import { useCallback, useEffect, useState } from "react";
import { mandar } from "../http";
import type { Ameaca, Npc, Personagem } from "../tipos";
import { useImagem, useLink } from "../tela";

type Registro = Npc | Ameaca;

type Campo = { chave: string; rotulo: string; tipo: "texto" | "numero" | "area" | "imagem" };

const CAMPOS: Record<string, Campo[]> = {
  npc: [
    { chave: "nome", rotulo: "Nome", tipo: "texto" },
    { chave: "retrato", rotulo: "Retrato", tipo: "imagem" },
    { chave: "nota", rotulo: "Quem é / o que sabe", tipo: "area" },
  ],
  ameaca: [
    { chave: "nome", rotulo: "Nome", tipo: "texto" },
    { chave: "vd", rotulo: "VD", tipo: "texto" },
    { chave: "pv", rotulo: "PV", tipo: "numero" },
    { chave: "defesa", rotulo: "Defesa", tipo: "numero" },
    { chave: "retrato", rotulo: "Retrato", tipo: "imagem" },
    { chave: "nota", rotulo: "Ataques, resistências, o que ela faz", tipo: "area" },
  ],
};

export function Cofre({
  tabela,
  registros,
  tipo,
  vazio,
  personagens,
}: {
  tabela: "npc" | "ameaca" | "handout" | "mapa";
  registros: Registro[];
  tipo: string;
  vazio: string;
  personagens?: Personagem[];
}) {
  const [lista, setLista] = useState<Registro[]>(registros);
  const [erro, setErro] = useState("");
  const [editando, setEditando] = useState<Registro | null>(null);
  const [busca, setBusca] = useState("");
  const [aviso, setAviso] = useState("");

  useEffect(() => setLista(registros), [registros]);

  const recarregar = useCallback(async () => {
    try {
      const r = await mandar<{ acervo: { npcs: Npc[]; ameacas: Ameaca[] } }>("/api/mesa", "POST", {});
      void r;
    } catch {
      /* ignorado: a lista é atualizada pela página no próximo carregamento */
    }
  }, []);
  void recarregar;

  async function criar() {
    setErro("");
    const base: Record<string, unknown> = { nome: "" };
    if (tabela === "ameaca") {
      base.pv = 10;
      base.defesa = 10;
      base.vd = "";
    }
    try {
      const r = await mandar<{ linha: Registro }>("/api/cofre", "POST", { tabela, dados: base });
      setLista((atual) => [...atual, r.linha]);
      setEditando(r.linha);
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  async function salvar(registro: Registro) {
    try {
      await mandar("/api/cofre", "PATCH", { tabela, id: registro.id, dados: registro });
      setLista((atual) => atual.map((x) => (x.id === registro.id ? registro : x)));
      setEditando(null);
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  async function apagar(id: string) {
    try {
      await mandar(`/api/cofre?tabela=${tabela}&id=${id}`, "DELETE");
      setLista((atual) => atual.filter((x) => x.id !== id));
      if (editando?.id === id) setEditando(null);
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  /** Manda a ameaça direto para a ordem do combate, com o PV da ficha dela. */
  async function paraOLuta(a: Ameaca) {
    setErro("");
    setAviso("");
    try {
      await mandar("/api/combate", "POST", {
        acao: "incluir",
        participante: { nome: a.nome, pv: a.pv, pv_max: a.pv, inimigo: true, iniciativa: 0 },
      });
      setAviso(`${a.nome} entrou no combate com ${a.pv} PV. Faltou só rolar a iniciativa na aba Combate.`);
    } catch (e) {
      const msg = (e as Error).message;
      setErro(
        /em andamento/i.test(msg)
          ? "Nenhum combate aberto. Comece o combate na aba Combate e depois puxe a ameaça de novo."
          : msg,
      );
    }
  }

  const filtrados = lista.filter((r) =>
    `${r.nome} ${"nota" in r ? r.nota : ""}`.toLowerCase().includes(busca.toLowerCase()),
  );

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}
      {aviso ? <div className="aviso bom">{aviso}</div> : null}

      <div className="entre linha" style={{ marginBottom: "0.7rem" }}>
        <input
          placeholder="procurar pelo nome…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          style={{ maxWidth: "18rem" }}
        />
        <button className="principal" onClick={criar}>
          + {tipo === "npc" ? "NPC" : tipo === "ameaca" ? "ameaça" : "novo"}
        </button>
      </div>

      {editando ? (
        <div className="cartao" style={{ marginBottom: "0.7rem", borderColor: "var(--tinta)" }}>
          <div className="entre linha" style={{ marginBottom: "0.5rem" }}>
            <h2>{editando.id ? "editando" : "novo"}</h2>
            <button className="fantasma pequeno" onClick={() => setEditando(null)}>
              fechar
            </button>
          </div>
          <Editor
            tabela={tabela}
            registro={editando}
            personagens={personagens}
            aoSalvar={salvar}
            aoApagar={() => void apagar(editando.id)}
          />
        </div>
      ) : null}

      <div className="grade grade-3">
        {filtrados.map((r) => (
          <Cartao
            key={r.id}
            registro={r}
            tipo={tipo}
            aoAbrir={() => setEditando(r)}
            aoLuta={tipo === "ameaca" ? () => void paraOLuta(r as Ameaca) : undefined}
          />
        ))}
      </div>

      {filtrados.length === 0 && !editando ? <div className="vazio">{vazio}</div> : null}
    </div>
  );
}

function Cartao({
  registro,
  tipo,
  aoAbrir,
  aoLuta,
}: {
  registro: Registro;
  tipo: string;
  aoAbrir: () => void;
  aoLuta?: () => void;
}) {
  const link = useLink(registro.retrato ?? null);
  const ameaca = tipo === "ameaca" ? (registro as Ameaca) : null;

  return (
    <div className="cartao" style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
      {link ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={link}
          alt=""
          style={{ width: 54, height: 54, borderRadius: 6, objectFit: "cover", flexShrink: 0 }}
        />
      ) : (
        <div
          style={{
            width: 54,
            height: 54,
            borderRadius: 6,
            background: "var(--papel-fundo)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            color: "var(--tinta-fraca)",
            flexShrink: 0,
          }}
        >
          {(registro.nome || "?").slice(0, 1).toUpperCase()}
        </div>
      )}

      <div style={{ flex: 1, minWidth: 0 }}>
        <b style={{ display: "block", fontSize: "0.95rem" }}>{registro.nome || "sem nome"}</b>
        {ameaca ? (
          <div className="linha" style={{ gap: "0.25rem", marginTop: "0.15rem" }}>
            {ameaca.vd ? <span className="etiqueta">VD {ameaca.vd}</span> : null}
            <span className="etiqueta verm">{ameaca.pv} PV</span>
            <span className="etiqueta amarelo">Def {ameaca.defesa}</span>
          </div>
        ) : null}
        <p className="fraco" style={{ fontSize: "0.8rem", margin: "0.25rem 0 0", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
          {registro.nota || "sem anotação"}
        </p>
        <div className="linha" style={{ marginTop: "0.35rem", gap: "0.35rem" }}>
          <button className="pequeno" onClick={aoAbrir}>
            abrir
          </button>
          {aoLuta ? (
            <button className="pequeno" onClick={aoLuta} title="põe esta ameaça na ordem do combate">
              pôr na luta
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Editor({
  tabela,
  registro,
  personagens,
  aoSalvar,
  aoApagar,
}: {
  tabela: string;
  registro: Registro;
  personagens?: Personagem[];
  aoSalvar: (r: Registro) => void;
  aoApagar: () => void;
}) {
  const [r, setR] = useState<Registro>({ ...registro });
  const { escolher, enviando } = useImagem();
  const link = useLink(r.retrato ?? null);
  const campos = CAMPOS[tabela] ?? CAMPOS.npc;

  function mudar(chave: string, valor: unknown) {
    setR((atual) => ({ ...atual, [chave]: valor }) as Registro);
  }

  return (
    <div>
      <div className="grade grade-2">
        {campos.map((c) => {
          if (c.tipo === "imagem") {
            return (
              <div className="campo" key={c.chave}>
                <label>{c.rotulo}</label>
                <div className="linha">
                  {link ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={link} alt="" style={{ width: 60, height: 60, borderRadius: 6, objectFit: "cover" }} />
                  ) : null}
                  <label className="botao pequeno" style={{ marginBottom: 0 }}>
                    {enviando ? "subindo…" : link ? "trocar" : "escolher imagem"}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const up = await escolher(f);
                        if (up) mudar("retrato", up.caminho);
                      }}
                    />
                  </label>
                  {r.retrato ? (
                    <button className="fantasma pequeno" onClick={() => mudar("retrato", null)}>
                      tirar
                    </button>
                  ) : null}
                </div>
              </div>
            );
          }
          if (c.tipo === "area") {
            return (
              <div className="campo" key={c.chave} style={{ gridColumn: "1 / -1" }}>
                <label>{c.rotulo}</label>
                <textarea
                  value={String((r as unknown as Record<string, unknown>)[c.chave] ?? "")}
                  rows={4}
                  onChange={(e) => mudar(c.chave, e.target.value)}
                />
              </div>
            );
          }
          return (
            <div className="campo" key={c.chave}>
              <label>{c.rotulo}</label>
              <input
                type={c.tipo === "numero" ? "number" : "text"}
                value={String((r as unknown as Record<string, unknown>)[c.chave] ?? "")}
                onChange={(e) => mudar(c.chave, c.tipo === "numero" ? Number(e.target.value) : e.target.value)}
              />
            </div>
          );
        })}
      </div>

      {tabela === "handout" && personagens ? (
        <div className="campo">
          <label>Quem vê</label>
          <select
            value={(r as unknown as { para_personagem?: string | null }).para_personagem ?? ""}
            onChange={(e) => mudar("para_personagem", e.target.value || null)}
          >
            <option value="">todo o grupo</option>
            {personagens.map((p) => (
              <option key={p.id} value={p.id}>
                só {p.nome}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="linha" style={{ marginTop: "0.4rem" }}>
        <button className="principal" onClick={() => aoSalvar(r)}>
          salvar
        </button>
        <button className="perigo" onClick={aoApagar}>
          apagar
        </button>
      </div>
    </div>
  );
}
