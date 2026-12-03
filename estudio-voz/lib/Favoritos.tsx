"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { banco, type VozSalva } from "./banco";
import { acharTimbre, acharVoz, timbres } from "./vozes";
import { gerarAudio } from "./motor";
import { tocar } from "./Player";
import { removerVozNaNuvem } from "./sync";

export function Favoritos() {
  const [vozes, setVozes] = useState<VozSalva[]>([]);
  const [editando, setEditando] = useState<string>("");
  const [nome, setNome] = useState("");
  const [teste, setTeste] = useState("");

  const ler = () => setVozes(banco.estado().vozes);

  useEffect(() => {
    ler();
    const ouvir = () => ler();
    window.addEventListener("estudio:mudou", ouvir);
    return () => window.removeEventListener("estudio:mudou", ouvir);
  }, []);

  const ouvir = async (v: VozSalva) => {
    const frase =
      teste.trim() ||
      "Esta é a minha voz de narração. Assim ela soa quando eu leio uma história.";
    try {
      const r = await gerarAudio(
        frase,
        {
          vozId: v.vozBaseId,
          timbreId: v.timbreId,
          velocidade: v.ajustes.velocidade,
          tom: v.ajustes.tom,
          pausaParagrafo: v.ajustes.pausaParagrafo,
          pausaFrase: v.ajustes.pausaFrase,
          respiracaoCada: v.ajustes.respiracaoCada,
          suspiro: v.ajustes.suspiro,
          normalizar: true,
        },
        () => {},
      );
      tocar(URL.createObjectURL(r.wav), v.nome);
    } catch {
      /* silencioso: a tela já mostra o motivo nos ajustes */
    }
  };

  return (
    <div>
      <div className="olho">favoritos</div>
      <h1 className="titulo-secao">Meu time de vozes.</h1>
      <p className="sub-secao">
        As que você nomeou. Dá para ouvir aqui na hora, sem gerar áudio novo.
      </p>

      <input
        value={teste}
        onChange={(e) => setTeste(e.target.value)}
        placeholder="Frase de teste (opcional) — use um trecho seu para ouvir de verdade"
        style={{
          width: "100%",
          padding: "0.65rem",
          borderRadius: 8,
          background: "rgba(0,0,0,.35)",
          border: "1px solid var(--linha-forte)",
          marginBottom: 14,
        }}
      />

      {vozes.length === 0 ? (
        <div className="cartao">
          <p style={{ marginTop: 0 }}>
            Nenhuma voz salva ainda. Vai em <Link href="/preview">Escolher voz</Link>, ouve as
            opções com o seu texto e marca a que gostar com a estrela.
          </p>
          <Link href="/preview" className="btn btn-principal">
            Escolher minha primeira voz
          </Link>
        </div>
      ) : (
        <div className="lista-audios">
          {vozes.map((v) => {
            const base = acharVoz(v.vozBaseId);
            const timbre = acharTimbre(v.timbreId);
            const aberto = editando === v.id;
            return (
              <div key={v.id} className="cartao">
                <div className="linha entre">
                  <div style={{ minWidth: 0 }}>
                    <b style={{ fontSize: "1rem", fontFamily: "var(--fonte-titulo)" }}>{v.nome}</b>
                    <div className="audio-meta">
                      <span className="audio-voz">
                        {base?.nome} · {base?.genero}
                      </span>
                      <span>{timbre.nome}</span>
                      <span>
                        vel {v.ajustes.velocidade.toFixed(2)} · pausa{" "}
                        {v.ajustes.pausaParagrafo.toFixed(1)}s
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="slot-play"
                    onClick={() => void ouvir(v)}
                    aria-label="Ouvir"
                  >
                    ▶
                  </button>
                </div>

                <div className="linha espaco" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-icone btn-fantasma"
                    onClick={() => {
                      setEditando(aberto ? "" : v.id);
                      setNome(v.nome);
                    }}
                  >
                    {aberto ? "fechar" : "editar"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-icone btn-fantasma"
                    onClick={() => {
                      if (confirm(`Apagar a voz "${v.nome}"? Os áudios já gerados continuam.`)) {
                        banco.apagarVoz(v.id);
                        void removerVozNaNuvem(v.id);
                      }
                    }}
                  >
                    apagar
                  </button>
                </div>

                {aberto && (
                  <div className="espaco">
                    <div className="fader-rotulo">nome</div>
                    <input
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "0.55rem",
                        borderRadius: 8,
                        background: "rgba(0,0,0,.35)",
                        border: "1px solid var(--linha-forte)",
                        marginTop: 4,
                      }}
                    />

                    <div className="console espaco">
                      <Campo
                        rotulo="velocidade"
                        valor={v.ajustes.velocidade}
                        min={0.7}
                        max={1.3}
                        passo={0.01}
                        texto={(x) => x.toFixed(2)}
                        ao={(x) =>
                          banco.atualizarVoz(v.id, {
                            ajustes: { ...v.ajustes, velocidade: x },
                          })
                        }
                      />
                      <Campo
                        rotulo="tom"
                        valor={v.ajustes.tom}
                        min={-6}
                        max={6}
                        passo={0.5}
                        texto={(x) => `${x > 0 ? "+" : ""}${x}`}
                        ao={(x) =>
                          banco.atualizarVoz(v.id, { ajustes: { ...v.ajustes, tom: x } })
                        }
                      />
                      <Campo
                        rotulo="pausa"
                        valor={v.ajustes.pausaParagrafo}
                        min={0}
                        max={3}
                        passo={0.1}
                        texto={(x) => `${x.toFixed(1)}s`}
                        ao={(x) =>
                          banco.atualizarVoz(v.id, {
                            ajustes: { ...v.ajustes, pausaParagrafo: x },
                          })
                        }
                      />
                    </div>

                    <div className="fader-rotulo espaco">timbre</div>
                    <div className="linha" style={{ gap: 5, marginTop: 4 }}>
                      {timbres.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          className="chip chip-btn"
                          data-ativo={v.timbreId === t.id}
                          onClick={() => banco.atualizarVoz(v.id, { timbreId: t.id })}
                        >
                          {t.nome}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="btn btn-principal espaco"
                      onClick={() => {
                        banco.renomearVoz(v.id, nome || v.nome);
                        setEditando("");
                      }}
                    >
                      Salvar alterações
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Campo({
  rotulo,
  valor,
  min,
  max,
  passo,
  texto,
  ao,
}: {
  rotulo: string;
  valor: number;
  min: number;
  max: number;
  passo: number;
  texto: (v: number) => string;
  ao: (v: number) => void;
}) {
  return (
    <div className="fader">
      <div className="fader-topo">
        <span className="fader-rotulo">{rotulo}</span>
        <span className="fader-valor">{texto(valor)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => ao(parseFloat(e.target.value))}
      />
    </div>
  );
}
