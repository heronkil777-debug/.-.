"use client";

import { useEffect, useState } from "react";

/**
 * Brasa acendendo na entrada: puro CSS, sem canvas, sem biblioteca.
 * Some sozinha em ~1,4 s, respeita prefers-reduced-motion e nunca bloqueia
 * clique, rolagem ou leitura — se o usuário tocar em qualquer lugar, sai na hora.
 */
export default function BrasaEntrada() {
  const [sair, setSair] = useState(false);

  useEffect(() => {
    if (window.sessionStorage.getItem("du:brasa") === "visto") {
      setSair(true);
      return;
    }
    window.sessionStorage.setItem("du:brasa", "visto");
    const t = window.setTimeout(() => setSair(true), 1700);
    const sairJa = () => setSair(true);
    window.addEventListener("pointerdown", sairJa, { once: true });
    window.addEventListener("scroll", sairJa, { once: true, passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pointerdown", sairJa);
      window.removeEventListener("scroll", sairJa);
    };
  }, []);

  if (sair) return null;

  return (
    <div className="brasa-entrada" aria-hidden="true">
      <div className="brasa-desenho">
        {Array.from({ length: 7 }).map((_, i) => {
          const ang = -160 + i * 22;
          const raio = 70 + (i % 3) * 26;
          const dx = Math.cos((ang * Math.PI) / 180) * raio;
          const dy = Math.sin((ang * Math.PI) / 180) * raio;
          return (
            <span
              key={i}
              className="brasa-faisca"
              style={
                {
                  "--dx": `${dx.toFixed(0)}px`,
                  "--dy": `${dy.toFixed(0)}px`,
                  animationDelay: `${0.18 + i * 0.06}s`,
                } as React.CSSProperties
              }
            />
          );
        })}
      </div>
    </div>
  );
}
