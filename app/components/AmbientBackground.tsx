"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Fundo "ambient glass" (item 8 da spec).
 *
 * Camadas, de trás pra frente:
 *  1. base sólida quase preta
 *  2. parede = capa em tela cheia, escala 110%, blur forte, cross-fade 800ms
 *  3. cortina com gradiente escuro
 *  4. três orbes com as cores extraídas da capa
 *  5. grão
 *  6. vinheta
 *
 * A extração de cor é client-side por Canvas. Se a imagem não permitir leitura
 * (CORS/tipo), cai nas três cores fixas da extensão — nunca fica sem cor.
 */

const FALLBACK: string[] = ["122, 92, 255", "255, 90, 165", "64, 196, 255"];

interface Props {
  cover: string | null;
  /** muda de música → reextrai a cor */
  trackKey: string;
}

/** K-means minúsculo (k=3) sobre amostras de pixel, ignorando quase-preto/branco. */
function dominantColors(source: CanvasImageSource): string[] {
  const canvas = document.createElement("canvas");
  const size = 48; // amostragem pequena: cor de capa não precisa de resolução
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  try {
    ctx.drawImage(source, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);
    const pixels: [number, number, number][] = [];
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 200) continue;
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (luma < 22 || luma > 245) continue; // quase preto/branco não define ambiente
      pixels.push([r, g, b]);
    }
    if (pixels.length < 12) return [];

    // inicializa com pixels bem espaçados no array (determinístico)
    let centroids: [number, number, number][] = [0, 1, 2].map((k) => {
      const px = pixels[Math.floor((pixels.length - 1) * ((k + 0.5) / 3))];
      return [px[0], px[1], px[2]] as [number, number, number];
    });

    for (let iter = 0; iter < 8; iter += 1) {
      const buckets: [number, number, number, number][] = centroids.map(() => [0, 0, 0, 0]);
      for (const [r, g, b] of pixels) {
        let best = 0;
        let bestDist = Infinity;
        centroids.forEach(([cr, cg, cb], idx) => {
          const d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2;
          if (d < bestDist) {
            bestDist = d;
            best = idx;
          }
        });
        buckets[best][0] += r;
        buckets[best][1] += g;
        buckets[best][2] += b;
        buckets[best][3] += 1;
      }
      centroids = centroids.map((c, idx) => {
        const [sr, sg, sb, n] = buckets[idx];
        return n === 0 ? c : [sr / n, sg / n, sb / n];
      });
    }

    // ordena por saturação: as cores mais "vivas" viram os orbes
    const sorted = centroids
      .map(([r, g, b]) => {
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const sat = max === 0 ? 0 : (max - min) / max;
        return { r, g, b, sat };
      })
      .sort((x, y) => y.sat - x.sat)
      .map(({ r, g, b }) => `${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}` as string);

    while (sorted.length < 3) sorted.push(FALLBACK[sorted.length]);
    return sorted.slice(0, 3);
  } catch {
    return []; // canvas "tainted" (CORS) → fallback
  }
}

export function AmbientBackground({ cover, trackKey }: Props) {
  const [colors, setColors] = useState<string[]>(FALLBACK);
  const [layers, setLayers] = useState<{ a: string | null; b: string | null; showA: boolean }>({
    a: null,
    b: cover,
    showA: false,
  });
  const imgRef = useRef<HTMLImageElement | null>(null);

  // cross-fade entre capas
  useEffect(() => {
    setLayers((prev) => {
      if (prev.b === cover) return prev;
      if (prev.b === null) return { a: null, b: cover, showA: false };
      return { a: prev.b, b: cover, showA: !prev.showA };
    });
  }, [cover]);

  // extração de cor
  useEffect(() => {
    if (!cover) {
      setColors(FALLBACK);
      return;
    }
    let cancelled = false;
    const img = new Image();
    // i.scdn.co manda CORS liberado; para data-URI também funciona
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.src = cover;
    img.onload = () => {
      if (cancelled) return;
      imgRef.current = img;
      const palette = dominantColors(img);
      if (palette.length > 0) setColors(palette);
      else setColors(FALLBACK);
    };
    img.onerror = () => {
      if (!cancelled) setColors(FALLBACK);
    };
    return () => {
      cancelled = true;
    };
  }, [cover, trackKey]);

  return (
    <>
      <div className="wall" aria-hidden>
        {layers.a && (
          <img
            src={layers.a}
            alt=""
            style={{ opacity: layers.showA ? 0 : 1 }}
            data-layer="a"
          />
        )}
        {layers.b && (
          <img
            src={layers.b}
            alt=""
            style={{ opacity: layers.b === layers.a ? 1 : layers.showA ? 1 : 0 }}
            data-layer="b"
          />
        )}
      </div>

      <div className="curtain" aria-hidden />

      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 1,
          overflow: "hidden",
          pointerEvents: "none",
          // as variáveis alimentam os orbes no CSS
          ["--accent-1" as string]: colors[0],
          ["--accent-2" as string]: colors[1] ?? colors[0],
          ["--accent-3" as string]: colors[2] ?? colors[1] ?? colors[0],
        }}
      >
        <div
          className="orb orb-a"
          style={{
            background:
              "radial-gradient(circle at 40% 35%, rgb(var(--accent-1)) 0%, rgba(var(--accent-1), 0.55) 38%, transparent 72%)",
            left: "-18%",
            top: "-22%",
            animationDelay: "0s",
          }}
        />
        <div
          className="orb orb-b"
          style={{
            background:
              "radial-gradient(circle at 55% 45%, rgb(var(--accent-2)) 0%, rgba(var(--accent-2), 0.5) 40%, transparent 74%)",
            right: "-22%",
            top: "6%",
            animationDelay: "-12s",
            animationDirection: "alternate-reverse",
          }}
        />
        <div
          className="orb orb-c"
          style={{
            background:
              "radial-gradient(circle at 50% 40%, rgb(var(--accent-3)) 0%, rgba(var(--accent-3), 0.45) 42%, transparent 76%)",
            left: "18%",
            bottom: "-32%",
            animationDelay: "-24s",
          }}
        />
      </div>

      <div className="top-light" aria-hidden />
      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />
    </>
  );
}
