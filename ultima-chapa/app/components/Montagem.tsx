"use client";

import { useState } from "react";
import { camadas } from "@/lib/noite";

/**
 * A montagem: de cima pra baixo, tocando em cada camada pra ler a
 * observação do Léo. Abre uma de cada vez — no celular, senão vira
 * uma parede de texto.
 */
export function Montagem() {
  const [aberta, setAberta] = useState<number | null>(0);

  return (
    <>
      <div className="montagem">
        {camadas.map((camada, i) => {
          const id = `camada-${i}`;
          const estaAberta = aberta === i;

          return (
            <div className="camada" key={camada.nome}>
              <button
                type="button"
                className="camada-botao"
                aria-expanded={estaAberta}
                aria-controls={id}
                onClick={() => setAberta(estaAberta ? null : i)}
              >
                <span className="camada-numero passe">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="camada-nome">{camada.nome}</span>
                <span className="camada-mais" aria-hidden="true" />
              </button>
              <div className="camada-faixa" aria-hidden="true" />
              <div className="camada-nota" id={id} data-aberta={estaAberta}>
                <div>
                  <p>{camada.nota}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="dica-montagem">Toca em cada camada</p>
    </>
  );
}
