"use client";

import { useCallback, useEffect, useState } from "react";
import { Casca } from "@/lib/vista/Casca";
import { Mapas } from "@/lib/vista/Mapa";
import { pegar } from "@/lib/http";
import type { Mapa } from "@/lib/tipos";

/**
 * O mapa visto pelo jogador: só leitura, e sem precisar recarregar a página.
 *
 * A cada 8 segundos o site pergunta de novo quais mapas existem. Quando o
 * mestre sobe um mapa novo (ou apaga o atual), o desenho troca sozinho na tela
 * de todo mundo. Não é tempo real de websocket: é uma releitura curta, que
 * aguenta internet ruim de celular no meio da sessão.
 */
export default function MapaDoJogador() {
  const [mapas, setMapas] = useState<Mapa[] | null>(null);
  const [noAr, setNoAr] = useState<string | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const r = await pegar<{ acervo: { mapas: Mapa[]; mapaAtual?: string | null } }>("/api/mesa");
      setMapas(r.acervo.mapas ?? []);
      setNoAr(r.acervo.mapaAtual ?? null);
      setErro("");
    } catch (e) {
      setErro((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void carregar();
    const relogio = setInterval(() => void carregar(), 8000);
    // voltou para a aba do navegador? pergunta na hora, sem esperar o relógio
    const aoVoltar = () => void carregar();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [carregar]);

  // o componente só é remontado quando o mapa no ar muda de verdade (o link da
  // imagem muda a cada releitura porque a assinatura vence): sem isso a imagem
  // piscava a cada 8 s

  return (
    <Casca papel="jogador" titulo="Mapa">
      {erro ? <div className="aviso erro">{erro}</div> : null}
      {mapas === null ? (
        <p className="fraco">abrindo o mapa…</p>
      ) : (
        <Mapas key={noAr ?? "vazio"} mapas={mapas} papel="jogador" noAr={noAr} />
      )}
    </Casca>
  );
}
