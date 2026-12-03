"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ajustesPadrao, presets, timbres, vozesBase, type Ajustes } from "./vozes";
import { banco, type VozSalva } from "./banco";
import { corrigir, estimar, tempoLegivel, sugerirNome, diffLado } from "./texto";
import { gerarAudio, wavParaMp3, type Progresso } from "./motor";
import { tocar } from "./Player";
import { subirAgora } from "./sync";

type Fase = "editar" | "corrigir" | "gerando" | "pronto";

export function Estudio() {
  const [texto, setTexto] = useState("");
  const [ajustes, setAjustes] = useState<Ajustes>(ajustesPadrao);
  const [vozes, setVozes] = useState<VozSalva[]>([]);
  const [vozEscolhida, setVozEscolhida] = useState<string>("");
  const [fase, setFase] = useState<Fase>("editar");
  const [correcao, setCorrecao] = useState<ReturnType<typeof corrigir> | null>(null);
  const [mensagem, setMensagem] = useState("");
  const [pct, setPct] = useState(0);
  const [wav, setWav] = useState<Blob | null>(null);
  const [mp3, setMp3] = useState<Blob | null>(null);
  const [duracao, setDuracao] = useState(0);
  const [urlWav, setUrlWav] = useState("");
  const [nomeAudio, setNomeAudio] = useState("");
  // se ele digitou o nome à mão, o site para de sugerir por cima
  const nomeManual = useRef(false);
  const [salvo, setSalvo] = useState(false);
  const sugestao = useRef({ titulo: "", numero: 0 });

  useEffect(() => {
    const e = banco.estado();
    setVozes(e.vozes);
    const primeira = e.vozes[0];
    if (primeira) {
      setVozEscolhida(primeira.id);
      setAjustes((a) => ({
        ...a,
        vozId: primeira.vozBaseId,
        timbreId: primeira.timbreId,
        velocidade: primeira.ajustes.velocidade,
        tom: primeira.ajustes.tom,
        pausaParagrafo: primeira.ajustes.pausaParagrafo,
        pausaFrase: primeira.ajustes.pausaFrase,
        respiracaoCada: primeira.ajustes.respiracaoCada,
        suspiro: primeira.ajustes.suspiro,
      }));
    }
  }, []);

  const conta = useMemo(() => estimar(texto, ajustes.velocidade), [texto, ajustes.velocidade]);

  // sugere o nome quando o texto muda
  useEffect(() => {
    if (!texto.trim()) return;
    const s = sugerirNome(texto);
    if (!s.titulo) {
      // sem título: nome genérico numerado, só se ainda não houver nome
      const proximo = banco.proximoNumero();
      if (!nomeManual.current) setNomeAudio(`${proximo} — Áudio`);
      sugestao.current = s;
      return;
    }
    // título igual ao anterior (ex.: só mudou o corpo): não mexe no nome
    if (s.titulo === sugestao.current.titulo && s.numero === sugestao.current.numero) return;
    sugestao.current = s;
    // título com número próprio ("1 — SEJA MINHA VISÃO") usa o número dele;
    // título sem número (capa da série) não recebe número, pra não colidir
    // com a faixa 1
    if (!nomeManual.current) {
      setNomeAudio(s.numero ? `${s.numero} — ${s.titulo}` : s.titulo);
    }
  }, [texto]);

  const mudar = <K extends keyof Ajustes>(k: K, v: Ajustes[K]) =>
    setAjustes((a) => ({ ...a, [k]: v }));

  const aplicarPreset = (id: string) => {
    const p = presets.find((x) => x.id === id);
    if (p) setAjustes((a) => ({ ...a, ...p.ajustes }));
  };

  const usarVozSalva = (id: string) => {
    setVozEscolhida(id);
    const v = vozes.find((x) => x.id === id);
    if (!v) return;
    setAjustes((a) => ({
      ...a,
      vozId: v.vozBaseId,
      timbreId: v.timbreId,
      velocidade: v.ajustes.velocidade,
      tom: v.ajustes.tom,
      pausaParagrafo: v.ajustes.pausaParagrafo,
      pausaFrase: v.ajustes.pausaFrase,
      respiracaoCada: v.ajustes.respiracaoCada,
      suspiro: v.ajustes.suspiro,
    }));
  };

  const conferir = () => {
    if (texto.trim().length < 10) {
      setMensagem("Cola um texto primeiro — pelo menos uma frase.");
      return;
    }
    const c = corrigir(texto);
    setCorrecao(c);
    setMensagem("");
    setFase(c.mudancas.length ? "corrigir" : "gerando");
    if (!c.mudancas.length) void gerar(texto);
  };

  const gerar = async (textoFinal: string) => {
    setFase("gerando");
    setPct(0);
    setWav(null);
    setMp3(null);
    setSalvo(false);
    const avisar: Progresso = (t) => setMensagem(t);
    try {
      const r = await gerarAudio(textoFinal, ajustes, avisar, (p) => setPct(p));
      const url = URL.createObjectURL(r.wav);
      setWav(r.wav);
      setDuracao(r.duracao);
      setUrlWav(url);
      setFase("pronto");
      setMensagem("");
      tocar(url, nomeAudio || "Prévia");

      // MP3 em segundo plano, para não travar a tela
      setMensagem("Gerando MP3...");
      wavParaMp3(r.wav)
        .then((m) => {
          setMp3(m);
          setMensagem("");
        })
        .catch(() => setMensagem("MP3 não saiu agora — o WAV está pronto para baixar."));
    } catch (err) {
      setFase("editar");
      const bruto = err instanceof Error ? err.message : "";
      // "Failed to fetch" quase sempre é o download do modelo, não a síntese
      const semRede = /fetch|network|load|onnx/i.test(bruto);
      setMensagem(
        semRede
          ? "A primeira geração precisa baixar o motor de voz (~90 MB) e não consegui chegar no servidor. Confere a internet e tenta de novo — o download continua de onde parou."
          : bruto
            ? `Não consegui gerar: ${bruto}`
            : "Não consegui gerar o áudio agora. Tenta de novo.",
      );
    }
  };

  const baixar = (blob: Blob, ext: string) => {
    const nome = (nomeAudio || "audio").replace(/[^\w\sÀ-ÿ—–-]/g, "").trim() || "audio";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${nome}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  const guardar = () => {
    if (!wav) return;
    const voz = vozes.find((v) => v.id === vozEscolhida);
    const vozBase = vozesBase.find((v) => v.id === ajustes.vozId);
    let base64 = "";
    const leitor = new FileReader();
    leitor.onload = () => {
      base64 = String(leitor.result);
      try {
        const guardado = banco.salvarAudio({
          nome: nomeAudio || "Áudio sem nome",
          vozSalvaId: voz?.id,
          vozNome: voz?.nome ?? vozBase?.nome ?? ajustes.vozId,
          texto,
          wav: base64,
          duracao,
        });
        setSalvo(true);
        setMensagem("Salvo no histórico, com o nome da voz que você usou.");
        // a subida para o cofre acontece em segundo plano, sem travar a tela
        void subirAgora(guardado.id);
      } catch (e) {
        setMensagem(
          e instanceof Error
            ? e.message
            : "Não deu para salvar — espaço do navegador cheio.",
        );
      }
    };
    leitor.readAsDataURL(wav);
  };

  return (
    <div>
      <div className="olho">estúdio</div>
      <h1 className="titulo-secao">Colar, ajustar, gerar.</h1>
      <p className="sub-secao">
        O texto é seu. O site só conserta o básico e te mostra o que vai mudar antes.
      </p>

      <div className="grade-2">
        {/* ---- coluna do texto ---- */}
        <div>
          <label htmlFor="texto" className="fader-rotulo" style={{ display: "block", marginBottom: 6 }}>
            seu texto
          </label>
          <textarea
            id="texto"
            className="editor"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={"Cole aqui o texto. Pode ser longo, com parágrafos e citação entre aspas.\n\nA quebra de linha em branco vira pausa de parágrafo."}
            spellCheck={true}
          />
          <div className="contador">
            <span>{conta.palavras} palavras</span>
            <span>≈ {tempoLegivel(conta.segundos)} falando</span>
            <button
              type="button"
              className="btn btn-icone btn-fantasma"
              onClick={async () => {
                try {
                  const r = await fetch("/textos/serie-criacao-queda-redencao.txt");
                  setTexto(await r.text());
                } catch {
                  /* sem rede: nada acontece */
                }
              }}
              title="Carrega a série CRIAÇÃO, QUEDA E REDENÇÃO para testar"
            >
              texto da série
            </button>
            <button
              type="button"
              className="btn btn-icone btn-fantasma"
              onClick={() => setTexto("")}
              disabled={!texto}
            >
              limpar
            </button>
          </div>
        </div>

        {/* ---- console ---- */}
        <div>
          <div className="cartao">
            <div className="linha entre" style={{ marginBottom: 8 }}>
              <span className="fader-rotulo">voz</span>
              <Link href="/preview" className="btn btn-icone btn-fantasma">
                comparar vozes
              </Link>
            </div>

            <select
              value={vozEscolhida || ajustes.vozId}
              onChange={(e) =>
                vozes.find((v) => v.id === e.target.value)
                  ? usarVozSalva(e.target.value)
                  : mudar("vozId", e.target.value)
              }
              style={{
                width: "100%",
                padding: "0.6rem",
                borderRadius: 8,
                background: "rgba(0,0,0,.35)",
                border: "1px solid var(--linha-forte)",
                marginBottom: 10,
              }}
            >
              {vozes.length > 0 && (
                <optgroup label="Minhas vozes">
                  {vozes.map((v) => (
                    <option key={v.id} value={v.id}>
                      ★ {v.nome}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Vozes do aparelho">
                {vozesBase.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.nome} · {v.genero} {v.acento}
                  </option>
                ))}
              </optgroup>
            </select>

            <div className="linha" style={{ gap: 6, marginBottom: 10 }}>
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="chip chip-btn"
                  onClick={() => aplicarPreset(p.id)}
                  title={p.descricao}
                >
                  {p.nome}
                </button>
              ))}
            </div>

            <div className="console">
              <Fader
                rotulo="velocidade"
                valor={ajustes.velocidade}
                min={0.7}
                max={1.3}
                passo={0.01}
                ao={(v) => mudar("velocidade", v)}
                texto={(v) => v.toFixed(2)}
              />
              <Fader
                rotulo="tom"
                valor={ajustes.tom}
                min={-6}
                max={6}
                passo={0.5}
                ao={(v) => mudar("tom", v)}
                texto={(v) => `${v > 0 ? "+" : ""}${v}`}
              />
              <Fader
                rotulo="pausa parágrafo"
                valor={ajustes.pausaParagrafo}
                min={0}
                max={3}
                passo={0.1}
                ao={(v) => mudar("pausaParagrafo", v)}
                texto={(v) => `${v.toFixed(1)}s`}
              />
              <Fader
                rotulo="pausa frase"
                valor={ajustes.pausaFrase}
                min={0}
                max={1.5}
                passo={0.05}
                ao={(v) => mudar("pausaFrase", v)}
                texto={(v) => `${v.toFixed(2)}s`}
              />
              <Fader
                rotulo="respiração"
                valor={ajustes.respiracaoCada}
                min={0}
                max={4}
                passo={1}
                ao={(v) => mudar("respiracaoCada", v)}
                texto={(v) => (v === 0 ? "off" : `a cada ${v}`)}
              />
              <div className="fader">
                <div className="fader-topo">
                  <span className="fader-rotulo">suspiro</span>
                  <span className="fader-valor">{ajustes.suspiro ? "sim" : "não"}</span>
                </div>
                <button
                  type="button"
                  className="chip chip-btn"
                  data-ativo={ajustes.suspiro}
                  onClick={() => mudar("suspiro", !ajustes.suspiro)}
                >
                  {ajustes.suspiro ? "ligado" : "ligar"}
                </button>
              </div>
              <div className="fader">
                <div className="fader-topo">
                  <span className="fader-rotulo">volume</span>
                  <span className="fader-valor">{ajustes.normalizar ? "rádio" : "cru"}</span>
                </div>
                <button
                  type="button"
                  className="chip chip-btn"
                  data-ativo={ajustes.normalizar}
                  onClick={() => mudar("normalizar", !ajustes.normalizar)}
                >
                  normalizar
                </button>
              </div>
            </div>

            <div className="fader-rotulo espaco">timbre</div>
            <div className="linha" style={{ gap: 5, marginTop: 4 }}>
              {timbres.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="chip chip-btn"
                  data-ativo={ajustes.timbreId === t.id}
                  onClick={() => mudar("timbreId", t.id)}
                  title={t.descricao}
                >
                  {t.nome}
                </button>
              ))}
            </div>

            <div className="fader-rotulo espaco">nome do áudio</div>
            <input
              value={nomeAudio}
              onChange={(e) => {
                nomeManual.current = true;
                setNomeAudio(e.target.value);
              }}
              placeholder="O site sugere pelo título — você pode trocar"
              style={{
                width: "100%",
                marginTop: 4,
                padding: "0.6rem",
                borderRadius: 8,
                background: "rgba(0,0,0,.35)",
                border: "1px solid var(--linha-forte)",
              }}
            />

            {mensagem && <div className="aviso espaco">{mensagem}</div>}

            {fase === "gerando" && (
              <div className="espaco">
                <div className="progresso">
                  <i style={{ width: `${pct}%` }} />
                </div>
                <div className="fraco" style={{ marginTop: 4 }}>
                  {pct}% — {mensagem || "sintetizando frase por frase"}
                </div>
              </div>
            )}

            {fase !== "pronto" && (
              <button
                type="button"
                className="btn btn-principal btn-grande espaco"
                onClick={conferir}
                disabled={fase === "gerando"}
              >
                {fase === "gerando" ? "Gerando..." : "Revisar e gerar"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ---- correção ---- */}
      {fase === "corrigir" && correcao && (
        <div className="cartao espaco-p">
          <div className="olho">antes de gerar · revise</div>
          <h2 style={{ fontSize: "1.3rem", marginBottom: 6 }}>
            Vou trocar {correcao.mudancas.length} coisinha
            {correcao.mudancas.length === 1 ? "" : "s"}
          </h2>
          <p className="fraco" style={{ marginTop: 0 }}>
            Nada da sua frase é reescrito — só acento, espaço, pontuação e abreviação.
          </p>

          {correcao.destruido && (
            <div className="aviso aviso-ruim espaco">
              Esse texto tem muita coisa fora do padrão. Corrigir tudo pode mudar o que você
              quis dizer. Recomendo revisar antes ou ajustar à mão.
            </div>
          )}

          <div className="diff espaco">
            {diffLado(correcao.original, correcao.corrigido).map((p, i) =>
              p.tipo === "igual" ? (
                <span key={i}>{p.de}</span>
              ) : (
                <span key={i}>
                  <del>{p.de}</del>
                  <ins>{p.para}</ins>
                </span>
              ),
            )}
          </div>

          <ul className="lista-mudancas">
            {correcao.mudancas.slice(0, 8).map((m, i) => (
              <li key={i}>
                <b>{m.de.trim()}</b> → {m.para.trim()} <span className="fraco">({m.motivo})</span>
              </li>
            ))}
          </ul>

          <div className="linha espaco" style={{ gap: 8 }}>
            <button
              type="button"
              className="btn btn-principal"
              onClick={() => {
                setTexto(correcao.corrigido);
                void gerar(correcao.corrigido);
              }}
            >
              Aprovar e gerar
            </button>
            <button type="button" className="btn btn-fantasma" onClick={() => void gerar(texto)}>
              Gerar sem corrigir
            </button>
            <button type="button" className="btn btn-fantasma" onClick={() => setFase("editar")}>
              Voltar ao texto
            </button>
          </div>
        </div>
      )}

      {/* ---- resultado ---- */}
      {fase === "pronto" && wav && (
        <div className="cartao espaco-p">
          <div className="olho">áudio pronto</div>
          <h2 style={{ fontSize: "1.3rem", marginBottom: 4 }}>{nomeAudio || "Sem nome"}</h2>
          <p className="fraco" style={{ marginTop: 0 }}>
            {tempoLegivel(duracao)} · {ajustes.vozId} · gerado no seu aparelho
          </p>

          <audio controls src={urlWav} style={{ width: "100%", margin: "0.6rem 0" }} />

          <div className="linha" style={{ gap: 8 }}>
            <button type="button" className="btn btn-principal" onClick={() => baixar(wav, "wav")}>
              Baixar WAV
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => mp3 && baixar(mp3, "mp3")}
              disabled={!mp3}
            >
              {mp3 ? "Baixar MP3" : "MP3 preparando..."}
            </button>
            <button
              type="button"
              className="btn btn-fantasma"
              onClick={guardar}
              disabled={salvo}
            >
              {salvo ? "Salvo ✓" : "Salvar no histórico"}
            </button>
            <button
              type="button"
              className="btn btn-fantasma"
              onClick={() => {
                setFase("editar");
                setWav(null);
                setMp3(null);
              }}
            >
              Gerar outro
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Fader({
  rotulo,
  valor,
  min,
  max,
  passo,
  ao,
  texto,
}: {
  rotulo: string;
  valor: number;
  min: number;
  max: number;
  passo: number;
  ao: (v: number) => void;
  texto: (v: number) => string;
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
        aria-label={rotulo}
      />
    </div>
  );
}
