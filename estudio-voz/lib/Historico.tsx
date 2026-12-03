"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { banco, DIAS_LIXEIRA_UI, limparLixeiraVencida, type AudioSalvo } from "./banco";
import { tempoLegivel } from "./texto";
import { tocar } from "./Player";
import { apagarNaNuvem } from "./sync";

function data(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function baixar(a: AudioSalvo, ext: "wav" | "mp3") {
  if (ext === "mp3") return;
  const link = document.createElement("a");
  link.href = a.wav;
  link.download = `${a.nome}.wav`;
  link.click();
}

export function Historico() {
  const [audios, setAudios] = useState<AudioSalvo[]>([]);
  const [filtro, setFiltro] = useState("");
  const [busca, setBusca] = useState("");

  const ler = () => {
    limparLixeiraVencida();
    setAudios(banco.estado().audios.filter((a) => !a.apagadoEm));
  };

  useEffect(() => {
    ler();
    const ouvir = () => ler();
    window.addEventListener("estudio:mudou", ouvir);
    return () => window.removeEventListener("estudio:mudou", ouvir);
  }, []);

  const vozesUnicas = Array.from(new Set(audios.map((a) => a.vozNome)));
  const lista = audios.filter(
    (a) =>
      (!filtro || a.vozNome === filtro) &&
      (!busca || a.nome.toLowerCase().includes(busca.toLowerCase())),
  );

  return (
    <div>
      <div className="olho">histórico</div>
      <h1 className="titulo-secao">Tudo que você já gerou.</h1>
      <p className="sub-secao">
        Com a voz de origem em cada linha — porque a série inteira tem que ser na mesma voz.
      </p>

      <input
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar pelo nome do áudio"
        style={{
          width: "100%",
          padding: "0.65rem",
          borderRadius: 8,
          background: "rgba(0,0,0,.35)",
          border: "1px solid var(--linha-forte)",
          marginBottom: 10,
        }}
      />

      {vozesUnicas.length > 1 && (
        <div className="linha" style={{ gap: 5, marginBottom: 12 }}>
          <button
            type="button"
            className="chip chip-btn"
            data-ativo={!filtro}
            onClick={() => setFiltro("")}
          >
            todas
          </button>
          {vozesUnicas.map((v) => (
            <button
              key={v}
              type="button"
              className="chip chip-btn"
              data-ativo={filtro === v}
              onClick={() => setFiltro(v)}
            >
              {v}
            </button>
          ))}
        </div>
      )}

      {lista.length === 0 ? (
        <div className="cartao">
          <p style={{ marginTop: 0 }}>
            {audios.length === 0
              ? "Nada aqui ainda. Gera o primeiro áudio no Estúdio que ele aparece nesta lista."
              : "Nenhum áudio com esse filtro."}
          </p>
          {audios.length === 0 && (
            <Link href="/estudio" className="btn btn-principal">
              Ir para o Estúdio
            </Link>
          )}
        </div>
      ) : (
        <div className="lista-audios">
          {lista.map((a) => (
            <div key={a.id} className="audio-item">
              <button
                type="button"
                className="slot-play"
                onClick={() => tocar(a.wav, a.nome)}
                aria-label={`Tocar ${a.nome}`}
              >
                ▶
              </button>
              <div className="audio-corpo">
                <b>{a.nome}</b>
                <div className="audio-meta">
                  <span className="audio-voz">★ {a.vozNome}</span>
                  <span>{tempoLegivel(a.duracao)}</span>
                  <span>{data(a.criadoEm)}</span>
                </div>
              </div>
              <div style={{ display: "grid", gap: 4 }}>
                <button
                  type="button"
                  className="btn btn-icone btn-fantasma"
                  onClick={() => baixar(a, "wav")}
                >
                  wav
                </button>
                <button
                  type="button"
                  className="btn btn-icone btn-perigo"
                  onClick={() => {
                    banco.apagarAudio(a.id);
                    void apagarNaNuvem(a.id, false);
                  }}
                  title={`Vai para a lixeira por ${DIAS_LIXEIRA_UI} dias`}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="aviso espaco-p">
        Apagar aqui <b>não apaga de verdade</b>: vai para a Lixeira e fica {DIAS_LIXEIRA_UI} dias
        esperando você lembrar que precisava.
      </div>
    </div>
  );
}
