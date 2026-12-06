"use client";

import { useEffect, useMemo, useState } from "react";
import type { Galeria } from "../conteudo";
import { IconeFechar, IconeSetaVoltar, IconeSeta } from "./Icones";

/** Galeria com filtro por categoria e visualização ampliada (com teclado). */
export function GaleriaDeArtes({ artes }: { artes: Galeria[] }) {
  const [filtro, setFiltro] = useState("todas");
  const [aberta, setAberta] = useState<number | null>(null);

  const categorias = useMemo(() => {
    const vistas: string[] = [];
    for (const a of artes) {
      if (a.categoria && !vistas.includes(a.categoria)) vistas.push(a.categoria);
    }
    return vistas;
  }, [artes]);

  const visiveis = filtro === "todas" ? artes : artes.filter((a) => a.categoria === filtro);

  /* teclado: esc fecha, setas passam */
  useEffect(() => {
    if (aberta === null) return;
    function tecla(e: KeyboardEvent) {
      if (e.key === "Escape") setAberta(null);
      if (e.key === "ArrowRight") setAberta((i) => (i === null ? i : Math.min(visiveis.length - 1, i + 1)));
      if (e.key === "ArrowLeft") setAberta((i) => (i === null ? i : Math.max(0, i - 1)));
    }
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("keydown", tecla);
    };
  }, [aberta, visiveis.length]);

  /* com a visualização aberta, trava a rolagem do fundo e captura o scroll
     (no celular o "toque fora" nunca acontece: a tela é toda a arte) */
  useEffect(() => {
    if (aberta === null) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function roda(e: WheelEvent) {
      e.preventDefault();
      if (Math.abs(e.deltaY) < 12) return;
      setAberta((i) => {
        if (i === null) return i;
        const passo = e.deltaY > 0 ? 1 : -1;
        return Math.min(visiveis.length - 1, Math.max(0, i + passo));
      });
    }
    window.addEventListener("wheel", roda, { passive: false });
    return () => {
      window.removeEventListener("wheel", roda);
      document.body.style.overflow = anterior;
    };
  }, [aberta, visiveis.length]);

  if (!artes.length) {
    return (
      <div className="cartao vazio-painel" style={{ padding: "2.4rem 1.4rem" }}>
        <b>O portfólio ainda está vazio</b>
        <p className="fraco" style={{ fontSize: "0.9rem", maxWidth: "42ch" }}>
          As artes entram pelo painel, uma por uma, com título, descrição e categoria. Assim que a
          primeira subir, ela aparece aqui em grade.
        </p>
        <a className="botao claro pequeno" href="/painel">
          abrir o painel
        </a>
      </div>
    );
  }

  const atual = aberta === null ? null : visiveis[aberta];

  return (
    <>
      {categorias.length > 1 ? (
        <div className="abas">
          <button
            className={`aba ${filtro === "todas" ? "ativa" : ""}`}
            onClick={() => setFiltro("todas")}
          >
            Todas
          </button>
          {categorias.map((c) => (
            <button
              key={c}
              className={`aba ${filtro === c ? "ativa" : ""}`}
              onClick={() => setFiltro(c)}
            >
              {c}
            </button>
          ))}
        </div>
      ) : null}

      <div className="galeria">
        {visiveis.map((a, i) => (
          <button
            key={a.id}
            className="arte-card"
            onClick={() => setAberta(i)}
            aria-label={`abrir ${a.titulo || "arte"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.imagem} alt={a.titulo} loading="lazy" />
            <span className="arte-info">
              <b>{a.titulo || "Sem título"}</b>
              {a.categoria ? <small>{a.categoria}</small> : null}
            </span>
          </button>
        ))}
      </div>

      {atual ? (
        <div
          className="luz"
          role="dialog"
          aria-modal="true"
          aria-label={atual.titulo || "arte ampliada"}
          onClick={() => setAberta(null)}
        >
          <div className="luz-caixa" onClick={(e) => e.stopPropagation()}>
            <button className="luz-fechar" onClick={() => setAberta(null)} aria-label="fechar">
              <IconeFechar tamanho={20} />
            </button>

            {aberta !== null && aberta > 0 ? (
              <button
                className="luz-seta esquerda"
                onClick={() => setAberta((i) => (i === null ? i : i - 1))}
                aria-label="anterior"
              >
                <IconeSetaVoltar tamanho={20} />
              </button>
            ) : null}
            {aberta !== null && aberta < visiveis.length - 1 ? (
              <button
                className="luz-seta direita"
                onClick={() => setAberta((i) => (i === null ? i : i + 1))}
                aria-label="próxima"
              >
                <IconeSeta tamanho={20} />
              </button>
            ) : null}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={atual.imagem} alt={atual.titulo} />
            <div className="luz-texto">
              <b>{atual.titulo || "Sem título"}</b>
              {atual.categoria ? <span className="etiqueta">{atual.categoria}</span> : null}
              {atual.descricao ? <p>{atual.descricao}</p> : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
