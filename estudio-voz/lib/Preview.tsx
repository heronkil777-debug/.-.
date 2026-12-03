"use client";

import { useEffect, useRef, useState } from "react";
import { timbres, vozesBase } from "./vozes";
import { gerarAudio, type Progresso } from "./motor";
import { banco } from "./banco";
import { tocar } from "./Player";

type Slot = {
  chave: string;
  vozId: string;
  timbreId: string;
  url?: string;
  duracao?: number;
  escolhido?: boolean;
  gerando?: boolean;
  erro?: string;
};

const TOTAL_SLOTS = 5;

/** 5 timbres diferentes abrindo a lista — assim a comparação já começa variada. */
function montarIniciais(): Slot[] {
  const combos: { vozId: string; timbreId: string }[] = [
    { vozId: "pm_santa", timbreId: "grave" },
    { vozId: "pm_alex", timbreId: "profundo" },
    { vozId: "pm_santa", timbreId: "natural" },
    { vozId: "pm_alex", timbreId: "clara" },
    { vozId: "pm_santa", timbreId: "solene" },
  ];
  return combos.map((c, i) => ({ chave: `s${i}-${c.vozId}-${c.timbreId}`, ...c }));
}

export function Preview() {
  const [texto, setTexto] = useState("");
  const [trecho, setTrecho] = useState("");
  const [slots, setSlots] = useState<Slot[]>(montarIniciais());
  const [mensagem, setMensagem] = useState("");
  const [tocando, setTocando] = useState("");
  const [nomeVoz, setNomeVoz] = useState("");
  const [prontoParaNomear, setProntoParaNomear] = useState(false);

  useEffect(() => {
    const e = banco.estado();
    // reaproveita o texto do último áudio, se houver
    const ultimo = e.audios.find((a) => !a.apagadoEm);
    if (ultimo?.texto) {
      setTexto(ultimo.texto);
      setTrecho(pegarTrecho(ultimo.texto));
    }
  }, []);

  /** Pega um pedaço representativo: começa na primeira frase com mais de 80 letras. */
  const pegarTrecho = (t: string): string => {
    const limpo = t.replace(/\s+/g, " ").trim();
    if (limpo.length <= 240) return limpo;
    const frases = limpo.split(/(?<=[.!?…])\s+/);
    let acc = "";
    for (const f of frases) {
      if ((acc + " " + f).trim().length > 240) break;
      acc = (acc + " " + f).trim();
      if (acc.length >= 110) break;
    }
    return acc || limpo.slice(0, 240);
  };

  const gerarSlot = async (chave: string) => {
    const slot = slots.find((s) => s.chave === chave);
    if (!slot) return;
    if (!trecho.trim()) {
      setMensagem("Cola o texto primeiro — a comparação usa o seu trecho, não frase pronta.");
      return;
    }
    setSlots((ss) => ss.map((s) => (s.chave === chave ? { ...s, gerando: true, erro: undefined } : s)));

    const avisar: Progresso = (t) => setMensagem(t);
    try {
      const r = await gerarAudio(
        trecho,
        {
          vozId: slot.vozId,
          timbreId: slot.timbreId,
          velocidade: 1,
          tom: 0,
          pausaParagrafo: 0.6,
          pausaFrase: 0.25,
          respiracaoCada: 2,
          suspiro: false,
          normalizar: true,
        },
        avisar,
      );
      const url = URL.createObjectURL(r.wav);
      setSlots((ss) =>
        ss.map((s) =>
          s.chave === chave ? { ...s, gerando: false, url, duracao: r.duracao } : s,
        ),
      );
      setMensagem("");
      tocar(url, "Prévia de voz");
    } catch (err) {
      setSlots((ss) =>
        ss.map((s) =>
          s.chave === chave
            ? {
                ...s,
                gerando: false,
                erro: err instanceof Error ? err.message : "falhou",
              }
            : s,
        ),
      );
    }
  };

  const gerarTodos = async () => {
    for (const s of slots) {
      if (!s.url && !s.gerando) await gerarSlot(s.chave);
    }
  };

  /** Troca a voz de um slot por outra ainda não usada. */
  const trocar = (chave: string) => {
    const usadas = new Set(slots.map((s) => `${s.vozId}|${s.timbreId}`));
    const opcoes = vozesBase.flatMap((v) =>
      timbres.map((t) => ({ vozId: v.id, timbreId: t.id })),
    );
    const nova = opcoes.find((o) => !usadas.has(`${o.vozId}|${o.timbreId}`));
    if (!nova) {
      setMensagem("Não tenho outra combinação livre. Apague um slot ou use as que já existem.");
      return;
    }
    setSlots((ss) =>
      ss.map((s) =>
        s.chave === chave
          ? { chave: `s-${Date.now()}`, ...nova, escolhido: false }
          : s,
      ),
    );
  };

  const apagar = (chave: string) => {
    setSlots((ss) => {
      const sem = ss.filter((s) => s.chave !== chave);
      if (sem.length >= TOTAL_SLOTS) return sem;
      return [
        ...sem,
        { chave: `vazio-${Date.now()}`, vozId: "", timbreId: "", erro: "vazio" },
      ];
    });
  };

  const escolhidos = slots.filter((s) => s.escolhido);

  const salvar = () => {
    const s = escolhidos[0];
    if (!s) return;
    if (escolhidos.length > 1) {
      setMensagem("Marquei mais de uma. Vou salvar só a primeira; depois salve a outra.");
    }
    const nome = (nomeVoz || sugestao(s)).trim();
    banco.salvarVoz({
      nome,
      vozBaseId: s.vozId,
      timbreId: s.timbreId,
      ajustes: {
        velocidade: 1,
        tom: 0,
        pausaParagrafo: 0.9,
        pausaFrase: 0.35,
        respiracaoCada: 2,
        suspiro: false,
      },
    });
    setProntoParaNomear(false);
    setMensagem(`"${nome}" salva nas suas vozes. Agora ela aparece no Estúdio.`);
  };

  const sugestao = (s: Slot): string => {
    const v = vozesBase.find((x) => x.id === s.vozId);
    const t = timbres.find((x) => x.id === s.timbreId);
    return `${v?.nome ?? "Voz"} ${t?.nome.toLowerCase() ?? ""}`.trim();
  };

  return (
    <div>
      <div className="olho">escolher voz</div>
      <h1 className="titulo-secao">O mesmo trecho, lado a lado.</h1>
      <p className="sub-secao">
        A comparação só é justa se todo mundo falar a mesma coisa. Cola o texto, eu pego um
        pedaço e as vozes leem igual.
      </p>

      <textarea
        className="editor"
        style={{ minHeight: "8rem" }}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setTrecho(pegarTrecho(e.target.value));
        }}
        placeholder="Cole aqui o texto inteiro. Eu escolho um pedaço para a comparação."
      />
      <div className="linha" style={{ gap: 6, marginTop: 6 }}>
        <button
          type="button"
          className="btn btn-icone btn-fantasma"
          onClick={async () => {
            try {
              const r = await fetch("/textos/serie-criacao-queda-redencao.txt");
              const t = await r.text();
              setTexto(t);
              setTrecho(pegarTrecho(t));
            } catch {
              /* sem rede */
            }
          }}
        >
          usar o texto da série
        </button>
        <span className="fraco" style={{ alignSelf: "center" }}>
          o seu, de CRIAÇÃO, QUEDA E REDENÇÃO
        </span>
      </div>

      {trecho && (
        <div className="cartao espaco" style={{ fontSize: "0.84rem", lineHeight: 1.65 }}>
          <div className="fader-rotulo" style={{ marginBottom: 6 }}>
            trecho que vai ser lido
          </div>
          “{trecho}”
        </div>
      )}

      <div className="linha espaco" style={{ gap: 8 }}>
        <button type="button" className="btn btn-principal" onClick={gerarTodos}>
          Gerar as {slots.length} vozes
        </button>
        <span className="fraco">primeira vez demora: baixa o modelo uma única vez</span>
      </div>

      {mensagem && <div className="aviso espaco">{mensagem}</div>}

      <div className="slots espaco">
        {slots.map((s) => {
          if (s.erro === "vazio") {
            return (
              <div key={s.chave} className="slot" data-vazio="true">
                <span className="fraco">
                  slot vago
                  <br />
                  use "trocar" nos outros para trazer voz nova
                </span>
              </div>
            );
          }
          const v = vozesBase.find((x) => x.id === s.vozId);
          const t = timbres.find((x) => x.id === s.timbreId);
          return (
            <div key={s.chave} className="slot" data-escolhido={s.escolhido}>
              <button
                type="button"
                className="slot-play"
                data-tocando={tocando === s.chave}
                onClick={() => {
                  if (s.url) {
                    setTocando(s.chave);
                    tocar(s.url, sugestao(s));
                  } else void gerarSlot(s.chave);
                }}
                aria-label="Tocar amostra"
              >
                {s.gerando ? "…" : s.url ? "▶" : "↓"}
              </button>

              <div className="slot-info">
                <b>{sugestao(s)}</b>
                <span>
                  {v?.genero} · {v?.acento} · {t?.nome}
                </span>
                <Onda chave={s.chave} aceso={!!s.url} />
                {s.erro && s.erro !== "vazio" && (
                  <span style={{ color: "#eda08f" }}>não gerou: {s.erro}</span>
                )}
              </div>

              <div style={{ display: "grid", gap: 4 }}>
                <button
                  type="button"
                  className="btn btn-icone btn-fantasma"
                  onClick={() =>
                    setSlots((ss) =>
                      ss.map((x) => (x.chave === s.chave ? { ...x, escolhido: !x.escolhido } : x)),
                    )
                  }
                  title="Marcar como a escolhida"
                >
                  {s.escolhido ? "★" : "☆"}
                </button>
                <button
                  type="button"
                  className="btn btn-icone btn-fantasma"
                  onClick={() => trocar(s.chave)}
                  title="Trocar por outra voz"
                >
                  ⟳
                </button>
                <button
                  type="button"
                  className="btn btn-icone btn-fantasma"
                  onClick={() => apagar(s.chave)}
                  title="Apagar da lista"
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {escolhidos.length > 0 && (
        <div className="cartao espaco-p">
          <div className="olho">essa é a boa?</div>
          <h2 style={{ fontSize: "1.25rem", marginBottom: 8 }}>
            Dá um nome para {sugestao(escolhidos[0])}
          </h2>
          <input
            value={nomeVoz}
            onChange={(e) => setNomeVoz(e.target.value)}
            placeholder={sugestao(escolhidos[0])}
            style={{
              width: "100%",
              padding: "0.7rem",
              borderRadius: 8,
              background: "rgba(0,0,0,.35)",
              border: "1px solid var(--linha-forte)",
              marginBottom: 10,
            }}
          />
          <button type="button" className="btn btn-principal btn-grande" onClick={salvar}>
            Salvar como minha voz
          </button>
          <p className="fraco" style={{ marginBottom: 0 }}>
            Vai aparecer com estrela no Estúdio e no histórico, com esse nome.
          </p>
        </div>
      )}

      <div className="aviso espaco-p">
        <b>Como usar:</b> marca a estrela na que você gostou, dá um nome e ela passa a
        aparecer no Estúdio. Quando quiser outra combinação, use ⟳ para trocar a voz daquele
        slot — as opções rodam até acabarem.
      </div>
    </div>
  );
}

function Onda({ chave, aceso }: { chave: string; aceso: boolean }) {
  // barrinhas determinísticas por slot, só estética — não é o áudio real
  const semente = chave.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <div className="mini-onda" aria-hidden>
      {Array.from({ length: 26 }).map((_, i) => {
        const h = 3 + Math.abs(Math.sin((semente + i * 7) * 0.9)) * 14;
        return <i key={i} style={{ height: `${aceso ? h : 3}px` }} />;
      })}
    </div>
  );
}
