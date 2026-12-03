"use client";

import { useEffect, useState } from "react";
import { banco, DIAS_LIXEIRA_UI, limparLixeiraVencida } from "./banco";
import { tempoLegivel } from "./texto";
import { tocar } from "./Player";
import { apagarNaNuvem, restaurarNaNuvem } from "./sync";

function diasRestantes(apagadoEm: string): number {
  const passou = (Date.now() - new Date(apagadoEm).getTime()) / 86400000;
  return Math.max(0, Math.ceil(DIAS_LIXEIRA_UI - passou));
}

export function Lixeira() {
  const [itens, setItens] = useState<ReturnType<typeof banco.estado>["audios"]>([]);

  const ler = () => {
    limparLixeiraVencida();
    setItens(banco.estado().audios.filter((a) => a.apagadoEm));
  };

  useEffect(() => {
    ler();
    const ouvir = () => ler();
    window.addEventListener("estudio:mudou", ouvir);
    return () => window.removeEventListener("estudio:mudou", ouvir);
  }, []);

  return (
    <div>
      <div className="olho">lixeira</div>
      <h1 className="titulo-secao">Nada some por 7 dias.</h1>
      <p className="sub-secao">
        Foi você quem pediu — áudio importante já foi apagado achando que era lixo.
      </p>

      {itens.length === 0 ? (
        <div className="cartao fraco">Lixeira vazia. Tudo em ordem.</div>
      ) : (
        <div className="lista-audios">
          {itens.map((a) => (
            <div key={a.id} className="audio-item" data-apagado="true">
              <button
                type="button"
                className="slot-play"
                onClick={() => tocar(a.wav, a.nome)}
                aria-label="Ouvir"
              >
                ▶
              </button>
              <div className="audio-corpo">
                <b>{a.nome}</b>
                <div className="audio-meta">
                  <span className="audio-voz">★ {a.vozNome}</span>
                  <span>{tempoLegivel(a.duracao)}</span>
                  <span>
                    apaga em {diasRestantes(a.apagadoEm!)} dia
                    {diasRestantes(a.apagadoEm!) === 1 ? "" : "s"}
                  </span>
                </div>
              </div>
              <div style={{ display: "grid", gap: 4 }}>
                <button
                  type="button"
                  className="btn btn-icone btn-fantasma"
                  onClick={() => {
                    banco.restaurarAudio(a.id);
                    void restaurarNaNuvem(a.id);
                  }}
                >
                  voltar
                </button>
                <button
                  type="button"
                  className="btn btn-icone btn-perigo"
                  onClick={() => {
                    if (confirm("Apagar de vez? Isso não tem volta.")) {
                      banco.apagarDefinitivo(a.id);
                      void apagarNaNuvem(a.id, true);
                    }
                  }}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
