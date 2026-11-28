"use client";

import { useEffect, useRef, useState } from "react";
import { formatarNota } from "@/lib/types";

/**
 * A nota que se conta sozinha ao entrar na tela.
 *
 * O HTML sai do servidor já com o valor final — quem não tem JS, ou quem
 * prefere menos movimento, simplesmente vê o número pronto. A contagem é um
 * enfeite que só acontece por cima do estado correto.
 */
export function NotaAnimada({ valor }: { valor: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [atual, setAtual] = useState(valor);
  const [animou, setAnimou] = useState(false);

  useEffect(() => {
    const alvo = ref.current;
    if (!alvo || animou) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    let quadro = 0;

    const observador = new IntersectionObserver(
      (entradas) => {
        if (!entradas[0]?.isIntersecting) return;
        observador.disconnect();
        setAnimou(true);

        const inicio = performance.now();
        const duracao = 1250;
        /* parte de ~30% abaixo para dar a sensação de subir até a nota */
        const de = Math.max(0, valor - valor * 0.18);

        const passo = (agora: number) => {
          const t = Math.min(1, (agora - inicio) / duracao);
          /* easeOutExpo */
          const e = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
          setAtual(de + (valor - de) * e);
          if (t < 1) quadro = requestAnimationFrame(passo);
        };

        quadro = requestAnimationFrame(passo);
      },
      { threshold: 0.4 }
    );

    observador.observe(alvo);

    return () => {
      observador.disconnect();
      cancelAnimationFrame(quadro);
    };
  }, [valor, animou]);

  return <span ref={ref}>{formatarNota(animou ? atual : valor)}</span>;
}
