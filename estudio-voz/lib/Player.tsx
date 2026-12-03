"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Player fixo do rodapé.
 * Qualquer tela pode pedir para tocar um áudio disparando:
 *   window.dispatchEvent(new CustomEvent("estudio:tocar", { detail: { url, titulo } }))
 */
export function Player() {
  const [aberto, setAberto] = useState(false);
  const [url, setUrl] = useState<string>();
  const [titulo, setTitulo] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const ao = (e: Event) => {
      const d = (e as CustomEvent<{ url: string; titulo: string }>).detail;
      setUrl(d.url);
      setTitulo(d.titulo);
      setAberto(true);
      // espera o React trocar o src antes de tocar
      setTimeout(() => audio.current?.play().catch(() => {}), 60);
    };
    window.addEventListener("estudio:tocar", ao);
    return () => window.removeEventListener("estudio:tocar", ao);
  }, []);

  return (
    <div className="player" data-aberto={aberto}>
      <div className="player-txt">
        <b>{titulo || "Nada tocando"}</b>
      </div>
      <div style={{ flex: 1.6, minWidth: 0 }}>
        <audio ref={audio} controls src={url} preload="metadata" />
      </div>
      <button
        type="button"
        className="btn btn-icone btn-fantasma"
        onClick={() => {
          audio.current?.pause();
          setAberto(false);
        }}
        aria-label="Fechar player"
      >
        ✕
      </button>
    </div>
  );
}

export function tocar(url: string, titulo: string) {
  window.dispatchEvent(new CustomEvent("estudio:tocar", { detail: { url, titulo } }));
}
