"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Uma única camada client para toda a experiência do site.
 *
 * 1. Scroll com inércia (Lenis) — o "deslizar" suave entre páginas e seções.
 *    Nunca captura o scroll de quem pediu menos movimento no sistema.
 * 2. Revelação por interseção — o que entra na janela sobe e sai do borrão.
 * 3. Fio de progresso + cabeçalho que acende ao rolar.
 * 4. Revarre o DOM a cada navegação, porque cada página monta elementos novos.
 */
export function ProvedorExperiencia() {
  const pathname = usePathname();

  useEffect(() => {
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------------------------------------------------- 1. scroll suave */
    let limparLenis: (() => void) | undefined;

    if (!reduzir) {
      let cancelado = false;

      import("lenis").then(({ default: Lenis }) => {
        if (cancelado) return;

        const lenis = new Lenis({
          duration: 1.15,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          touchMultiplier: 1.6,
        });

        let raf = 0;
        const loop = (tempo: number) => {
          lenis.raf(tempo);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);

        /* âncoras internas passam pelo Lenis para não cortar a inércia */
        const aoClicar = (evento: MouseEvent) => {
          const alvo = (evento.target as HTMLElement | null)?.closest(
            'a[href^="#"], a[href*="/#"]'
          ) as HTMLAnchorElement | null;
          if (!alvo) return;

          const url = new URL(alvo.href, window.location.origin);
          if (url.pathname !== window.location.pathname) return;
          if (!url.hash) return;

          const destino = document.querySelector(url.hash);
          if (!destino) return;

          evento.preventDefault();
          lenis.scrollTo(destino as HTMLElement, { offset: -84, duration: 1.1 });
        };

        document.addEventListener("click", aoClicar);

        limparLenis = () => {
          cancelado = true;
          document.removeEventListener("click", aoClicar);
          cancelAnimationFrame(raf);
          lenis.destroy();
        };
      });

      var parar = () => limparLenis?.();
    }

    /* ------------------------------------ 2. revelação por interseção */
    const revelar = (alvo: Element) => alvo.classList.add("visto");

    const observador =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
            (entradas) => {
              for (const entrada of entradas) {
                if (!entrada.isIntersecting) continue;
                revelar(entrada.target);
                observador?.unobserve(entrada.target);
              }
            },
            { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
          )
        : null;

    const varrer = () => {
      const alvos = document.querySelectorAll(
        "[data-surgir]:not(.visto), .perfil:not(.visto), .atributos:not(.visto)"
      );

      if (!observador) {
        alvos.forEach(revelar);
        return;
      }
      alvos.forEach((alvo) => observador.observe(alvo));
    };

    /* o primeiro quadro já pode revelar o que está acima da dobra */
    const quadro = requestAnimationFrame(varrer);
    const rede = window.setTimeout(varrer, 320);

    /* ------------------------------------- 3. progresso e cabeçalho */
    const fio = document.querySelector<HTMLElement>(".progresso");
    const topo = document.querySelector<HTMLElement>(".topo");
    let pedido = 0;

    const aoRolar = () => {
      if (pedido) return;
      pedido = requestAnimationFrame(() => {
        pedido = 0;
        const altura = document.documentElement.scrollHeight - window.innerHeight;
        const p = altura > 0 ? Math.min(1, window.scrollY / altura) : 0;
        fio?.style.setProperty("--p", p.toFixed(4));
        if (topo) topo.dataset.rolando = window.scrollY > 24 ? "true" : "false";
      });
    };

    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", aoRolar, { passive: true });

    return () => {
      if (typeof parar === "function") parar();
      limparLenis?.();
      cancelAnimationFrame(quadro);
      window.clearTimeout(rede);
      window.removeEventListener("scroll", aoRolar);
      window.removeEventListener("resize", aoRolar);
      observador?.disconnect();
    };
  }, [pathname]);

  return null;
}
