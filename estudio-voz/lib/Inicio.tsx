"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { banco, limparLixeiraVencida, type AudioSalvo, type VozSalva } from "./banco";
import { tocar } from "./Player";
import { tempoLegivel } from "./texto";

function desde(iso: string): string {
  const d = new Date(iso);
  const hoje = new Date();
  const diff = Math.floor((hoje.getTime() - d.getTime()) / 86400000);
  if (diff === 0) return "hoje";
  if (diff === 1) return "ontem";
  if (diff < 7) return `${diff} dias atrás`;
  return d.toLocaleDateString("pt-BR");
}

export function Inicio() {
  const [vozes, setVozes] = useState<VozSalva[]>([]);
  const [audios, setAudios] = useState<AudioSalvo[]>([]);
  const [carregado, setCarregado] = useState(false);

  const ler = () => {
    const e = banco.estado();
    setVozes(e.vozes);
    setAudios(e.audios.filter((a) => !a.apagadoEm).slice(0, 6));
    setCarregado(true);
  };

  useEffect(() => {
    limparLixeiraVencida();
    ler();
    const ouvir = () => ler();
    window.addEventListener("estudio:mudou", ouvir);
    return () => window.removeEventListener("estudio:mudou", ouvir);
  }, []);

  const total = banco.estado().audios.filter((a) => !a.apagadoEm).length;

  return (
    <div>
      <div className="olho">seu estúdio</div>
      <h1 className="titulo-secao">Bom te ver, Marcelo.</h1>
      <p className="sub-secao">
        {carregado && total === 0
          ? "Nada gerado ainda. Cola o primeiro texto e a gente começa."
          : `${total} áudio${total === 1 ? "" : "s"} guardado${total === 1 ? "" : "s"} · tudo salvo neste aparelho`}
      </p>

      <Link href="/estudio" className="btn btn-principal btn-grande">
        + Novo áudio
      </Link>

      <div className="linha espaco" style={{ gap: "0.5rem" }}>
        <Link href="/preview" className="btn btn-fantasma btn-icone">
          Escolher voz
        </Link>
        <Link href="/favoritos" className="btn btn-fantasma btn-icone">
          Minhas vozes
        </Link>
        <Link href="/ajustes" className="btn btn-fantasma btn-icone">
          Ajustes
        </Link>
      </div>

      {vozes.length > 0 && (
        <>
          <div className="olho espaco-p">minhas vozes</div>
          <div className="lista-audios">
            {vozes.slice(0, 3).map((v) => (
              <div className="audio-item" key={v.id}>
                <div className="audio-corpo">
                  <b>{v.nome}</b>
                  <div className="audio-meta">
                    <span className="audio-voz">{v.vozBaseId}</span>
                    <span>criada {desde(v.criadaEm)}</span>
                  </div>
                </div>
                <Link href="/favoritos" className="btn btn-icone btn-fantasma">
                  abrir
                </Link>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="olho espaco-p">últimos áudios</div>
      {audios.length === 0 ? (
        <div className="cartao fraco">
          Ainda não tem áudio. Quando você gerar, eles aparecem aqui com o nome da voz que
          usou — igual você pediu.
        </div>
      ) : (
        <div className="lista-audios">
          {audios.map((a) => (
            <div className="audio-item" key={a.id}>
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
                  <span className="audio-voz">{a.vozNome}</span>
                  <span>{tempoLegivel(a.duracao)}</span>
                  <span>{desde(a.criadoEm)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="aviso espaco-p">
        Este é o Estúdio rodando <b>no seu aparelho</b>: as vozes são baixadas uma vez e
        ficam em cache, e o áudio nunca sai do navegador. A primeira geração é a mais
        demorada — depois fica rápido.
      </div>
    </div>
  );
}
