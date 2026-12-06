"use client";

/** Faz o bloco aparecer suavemente quando entra na tela (uma vez só). */
import { useEffect, useRef, useState } from "react";

export function Surgir({
  children,
  atraso = 0,
  className = "",
  as: Tag = "div",
}: {
  children: React.ReactNode;
  atraso?: number;
  className?: string;
  as?: "div" | "section" | "li";
}) {
  const alvo = useRef<HTMLElement | null>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const el = alvo.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisivel(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (e.isIntersecting) {
            setVisivel(true);
            obs.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const props = {
    ref: alvo as React.Ref<never>,
    className: `${className} ${visivel ? "surgiu" : "vai-surgir"}`,
    style: { animationDelay: atraso ? `${atraso}ms` : undefined },
  };

  return <Tag {...props}>{children}</Tag>;
}
