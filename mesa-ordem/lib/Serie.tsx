/** Série numérica com passo, para os campos de ficha. */
"use client";

import { useState } from "react";

export function Passo({
  valor,
  de,
  ate = 10,
  mudar,
  rotulo,
  pequeno,
}: {
  valor: number;
  de?: number;
  ate?: number;
  mudar: (n: number) => void;
  rotulo?: string;
  pequeno?: boolean;
}) {
  const [local, setLocal] = useState(String(valor));

  function aplicar(n: number) {
    const preso = Math.max(de ?? -5, Math.min(ate, n));
    setLocal(String(preso));
    mudar(preso);
  }

  return (
    <div className="passo">
      <button
        type="button"
        className={pequeno ? "pequeno" : undefined}
        onClick={() => aplicar(Number(local) - 1)}
        aria-label={`diminuir ${rotulo ?? ""}`}
      >
        −
      </button>
      <input
        value={local}
        inputMode="numeric"
        aria-label={rotulo}
        style={{ width: "2.6rem", textAlign: "center", padding: "0.1rem" }}
        onChange={(e) => {
          setLocal(e.target.value.replace(/[^-\d]/g, ""));
          const n = parseInt(e.target.value, 10);
          if (Number.isFinite(n)) mudar(Math.max(de ?? -5, Math.min(ate, n)));
        }}
        onBlur={() => setLocal(String(valor))}
      />
      <button
        type="button"
        className={pequeno ? "pequeno" : undefined}
        onClick={() => aplicar(Number(local) + 1)}
        aria-label={`aumentar ${rotulo ?? ""}`}
      >
        +
      </button>
    </div>
  );
}
