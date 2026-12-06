"use client";

import { useRef, useState } from "react";
import { IconeImagem, IconeLixeira } from "./Icones";

/**
 * Campo de imagem do painel: sobe do computador/celular, mostra a prévia e
 * deixa tirar. Guarda o CAMINHO no balde ("artes/123-abc.png"); quem monta a
 * URL é o servidor.
 */
export function CampoImagem({
  valor,
  aoMudar,
  pasta = "artes",
  rotulo = "imagem",
  proporcao = "4 / 3",
}: {
  valor: string;
  aoMudar: (caminho: string) => void;
  pasta?: string;
  rotulo?: string;
  proporcao?: string;
}) {
  const entrada = useRef<HTMLInputElement | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [previa, setPrevia] = useState("");

  /* o caminho guardado pode ser "artes/x.png" (balde) ou um link colado */
  const mostrar =
    previa || (valor.startsWith("http") || valor.startsWith("/") ? valor : valor ? `${containerBase()}${valor}` : "");

  async function subir(arquivo: File) {
    setErro("");
    setEnviando(true);
    try {
      const forma = new FormData();
      forma.append("arquivo", arquivo);
      forma.append("pasta", pasta);
      const r = await fetch("/api/painel/imagem", { method: "POST", body: forma });
      const json = (await r.json()) as { ok?: boolean; caminho?: string; url?: string; erro?: string };
      if (!r.ok || !json.caminho) throw new Error(json.erro || "não subiu");
      aoMudar(json.caminho);
      setPrevia(json.url || "");
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="campo-imagem">
      <div className="campo-imagem-quadro" style={{ aspectRatio: proporcao }}>
        {mostrar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mostrar} alt="" />
        ) : (
          <div className="campo-imagem-vazio">
            <IconeImagem tamanho={20} />
            <small>{rotulo}</small>
          </div>
        )}
      </div>

      <div className="linha" style={{ gap: "0.3rem" }}>
        <button
          type="button"
          className="botao claro pequeno"
          disabled={enviando}
          onClick={() => entrada.current?.click()}
        >
          <IconeImagem tamanho={14} /> {enviando ? "subindo…" : valor ? "trocar" : "adicionar imagem"}
        </button>

        {valor ? (
          <button
            type="button"
            className="botao fantasma pequeno"
            onClick={() => {
              aoMudar("");
              setPrevia("");
            }}
            aria-label="remover imagem"
          >
            <IconeLixeira tamanho={14} />
          </button>
        ) : null}
      </div>

      <input
        ref={entrada}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          if (arquivo) void subir(arquivo);
          e.target.value = "";
        }}
      />

      {erro ? <div className="aviso erro" style={{ fontSize: "0.78rem" }}>{erro}</div> : null}
    </div>
  );
}

/** Endereço do balde público — o mesmo que o servidor usa. */
function containerBase(): string {
  return "/img/";
}
