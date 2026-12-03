"use client";

import { useEffect, useState } from "react";
import { banco } from "./banco";
import { vozesBase } from "./vozes";
import { acompanhar, iniciar, sincronizar, type Situacao } from "./sync";
import * as nuvem from "./nuvem";

export function Ajustes() {
  const [chave, setChave] = useState("");
  const [msg, setMsg] = useState("");
  const [cofre, setCofre] = useState<Situacao>({
    ligada: false,
    logado: false,
    subindo: 0,
  });
  const [linhas, setLinhas] = useState({ vozes: 0, audios: 0, lixo: 0, espaco: "0 MB" });

  const ler = () => {
    const e = banco.estado();
    let bytes = 0;
    try {
      const cru = localStorage.getItem("estudio-voz:v1") ?? "";
      bytes = new Blob([cru]).size;
    } catch {
      /* nada */
    }
    setLinhas({
      vozes: e.vozes.length,
      audios: e.audios.filter((a) => !a.apagadoEm).length,
      lixo: e.audios.filter((a) => a.apagadoEm).length,
      espaco: `${(bytes / 1024 / 1024).toFixed(1)} MB`,
    });
    setChave(e.chaveApi ?? "");
  };

  useEffect(ler, []);

  useEffect(() => {
    const desligar = acompanhar(setCofre);
    void iniciar();
    return desligar;
  }, []);

  return (
    <div>
      <div className="olho">ajustes</div>
      <h1 className="titulo-secao">Motor, chave e backup.</h1>
      <p className="sub-secao">
        Tudo que é seu: vozes, áudios e configurações. Nada sai do seu aparelho sem você mandar.
      </p>

      {/* ---- cofre ---- */}
      <div className="cartao">
        <div className="linha entre" style={{ marginBottom: 6 }}>
          <span className="fader-rotulo">cofre na nuvem</span>
          <span
            className="chip"
            data-ativo={cofre.ligada && cofre.logado}
            style={{ fontSize: "0.72rem" }}
          >
            {cofre.ligada ? (cofre.logado ? "ligado" : "fora") : "desligado"}
          </span>
        </div>

        {cofre.ligada && cofre.logado ? (
          <>
            <p style={{ marginTop: 6, fontSize: "0.86rem" }}>
              Seus <b>MP3</b> sobem para o cofre e abrem em qualquer aparelho. O <b>WAV</b>{" "}
              fica no aparelho, que é de onde você baixa na hora — e é o que deixa o
              download rápido.
            </p>
            <p className="fraco" style={{ marginBottom: 8 }}>
              {cofre.subindo > 0
                ? `subindo ${cofre.subindo} áudio${cofre.subindo > 1 ? "s" : ""}…`
                : cofre.sincronizadoEm
                  ? `tudo em dia · ${new Date(cofre.sincronizadoEm).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`
                  : "aguardando a primeira sincronização"}
              {cofre.ultimoErro ? ` · ${cofre.ultimoErro}` : ""}
            </p>
            <div className="linha" style={{ gap: 8 }}>
              <button
                type="button"
                className="btn btn-principal"
                onClick={() => void sincronizar()}
              >
                Sincronizar agora
              </button>
              <button
                type="button"
                className="btn btn-fantasma"
                onClick={async () => {
                  await nuvem.sair();
                  location.reload();
                }}
              >
                sair da conta
              </button>
            </div>
          </>
        ) : (
          <p style={{ marginTop: 6, fontSize: "0.86rem", marginBottom: 0 }}>
            {cofre.ligada
              ? "O cofre está ligado, mas você não está dentro. Recarregue a página para entrar."
              : "Sem cofre ligado: tudo fica só neste aparelho. O backup abaixo é a sua segurança."}
          </p>
        )}
      </div>

      <div className="cartao espaco">
        <div className="fader-rotulo">motor de voz</div>
        <p style={{ marginTop: 6, fontSize: "0.86rem" }}>
          Rodando com as vozes do próprio navegador — {vozesBase.length} em português, cada uma
          com 6 jeitos de falar.
        </p>
        <p className="fraco" style={{ marginBottom: 0 }}>
          O modelo é baixado uma vez (~90 MB na primeira vez) e fica em cache. Depois disso,
          gera sem internet.
        </p>
      </div>

      <div className="cartao espaco">
        <div className="fader-rotulo">chave de voz paga (opcional)</div>
        <p style={{ marginTop: 6, fontSize: "0.86rem" }}>
          Quando você tiver uma chave do serviço de voz paga, cola aqui. As vozes de lá vão
          aparecer junto com as grátis, no mesmo lugar, sem mudar nada de tela.
        </p>
        <input
          value={chave}
          onChange={(e) => setChave(e.target.value)}
          placeholder="cole a chave aqui"
          style={{
            width: "100%",
            padding: "0.65rem",
            borderRadius: 8,
            background: "rgba(0,0,0,.35)",
            border: "1px solid var(--linha-forte)",
            marginTop: 8,
          }}
        />
        <div className="linha espaco" style={{ gap: 8 }}>
          <button
            type="button"
            className="btn btn-principal"
            onClick={() => {
              banco.salvarChave(chave);
              setMsg(chave.trim() ? "Chave salva. As vozes pagas entram quando eu ligar o motor." : "Chave removida.");
            }}
          >
            Salvar chave
          </button>
          <button
            type="button"
            className="btn btn-fantasma"
            onClick={() => {
              setChave("");
              banco.salvarChave("");
              setMsg("Chave removida.");
            }}
          >
            limpar
          </button>
        </div>
        {msg && <div className="aviso espaco">{msg}</div>}
      </div>

      <div className="cartao espaco">
        <div className="fader-rotulo">backup — o mais importante</div>
        <p style={{ marginTop: 6, fontSize: "0.86rem" }}>
          Baixa um arquivo com tudo: suas vozes, seus áudios e as configurações. Guarda no
          Drive, manda pra você mesmo no zap, salva onde quiser.
        </p>
        <div className="linha" style={{ gap: 8 }}>
          <button
            type="button"
            className="btn btn-principal"
            onClick={() => {
              const json = banco.exportar();
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
              a.download = `estudio-voz-backup-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
            }}
          >
            Baixar backup
          </button>
          <label className="btn btn-fantasma" style={{ cursor: "pointer" }}>
            Restaurar backup
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: "none" }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const fr = new FileReader();
                fr.onload = () => {
                  try {
                    banco.importar(String(fr.result));
                    ler();
                    setMsg("Backup restaurado.");
                  } catch (err) {
                    setMsg(err instanceof Error ? err.message : "Arquivo inválido.");
                  }
                };
                fr.readAsText(f);
              }}
            />
          </label>
        </div>
        <p className="fraco espaco" style={{ marginBottom: 0 }}>
          {linhas.vozes} vozes · {linhas.audios} áudios · {linhas.lixo} na lixeira ·{" "}
          {linhas.espaco} ocupados
        </p>
      </div>

      <div className="cartao espaco">
        <div className="fader-rotulo">código de recuperação</div>
        <p style={{ marginTop: 6, fontSize: "0.86rem" }}>
          Hoje o Estúdio não tem login: ele abre direto no seu aparelho, sem senha. Quando o
          login entrar (com o banco na nuvem), este é o lugar onde você baixa o código de
          recuperação em .txt — do jeito que você pediu.
        </p>
        <p className="fraco" style={{ marginBottom: 0 }}>
          Enquanto for só este aparelho, o backup acima é a sua recuperação. Guarda ele.
        </p>
      </div>
    </div>
  );
}
