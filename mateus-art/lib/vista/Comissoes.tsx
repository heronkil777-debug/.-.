"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { dinheiro } from "../pedido";
import type { Categoria, Servico } from "../conteudo";
import { IconeImagem, IconeMais, IconeCheck } from "./Icones";

/**
 * A grade de serviços com o efeito que o Mateus pediu: o cartão em foco cresce
 * e os vizinhos ficam um pouco menores. Funciona com MOUSE (hover) e com
 * TOQUE (o cartão tocado vira o foco; tocar de novo desfaz).
 *
 * Decisão de projeto: o efeito é de leitura ("quero ver esse"), não de compra.
 * Quem compra é o botão "adicionar", que leva a escolha pro pedido. Assim um
 * toque acidental no celular nunca põe um serviço de R$ 180 no carrinho.
 */
export function GradeServicos({
  categorias,
  servicos,
  iniciaisAdicionados,
}: {
  categorias: Categoria[];
  servicos: Servico[];
  iniciaisAdicionados: string[];
}) {
  const [foco, setFoco] = useState<string | null>(null);
  const [adicionados, setAdicionados] = useState<string[]>(iniciaisAdicionados);
  const [categoria, setCategoria] = useState<string>("todas");
  const grade = useRef<HTMLDivElement | null>(null);

  /* toque fora de qualquer cartão devolve o foco */
  useEffect(() => {
    function fora(e: PointerEvent) {
      const alvo = e.target as HTMLElement | null;
      if (!alvo?.closest(".servico")) setFoco(null);
    }
    document.addEventListener("pointerdown", fora, { passive: true });
    return () => document.removeEventListener("pointerdown", fora);
  }, []);

  const visiveis = useMemo(
    () => (categoria === "todas" ? servicos : servicos.filter((s) => s.categoria === categoria)),
    [categoria, servicos],
  );

  function alternar(id: string) {
    setAdicionados((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id],
    );
  }

  return (
    <>
      <div className="abas" role="tablist" aria-label="Categorias">
        <button
          role="tab"
          aria-selected={categoria === "todas"}
          className={`aba ${categoria === "todas" ? "ativa" : ""}`}
          onClick={() => setCategoria("todas")}
        >
          Todas
        </button>
        {categorias.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={categoria === c.id}
            className={`aba ${categoria === c.id ? "ativa" : ""}`}
            onClick={() => setCategoria(c.id)}
          >
            {c.nome}
          </button>
        ))}
      </div>

      <div className={`grade-servicos ${foco ? "tem-foco" : ""}`} ref={grade}>
        {visiveis.map((s) => {
          const marcado = adicionados.includes(s.id);
          const comFoco = foco === s.id;
          return (
            <div
              key={s.id}
              className={`servico ${comFoco ? "foco" : ""} ${marcado ? "marcado" : ""} ${
                foco && !comFoco ? "recuado" : ""
              }`}
              onMouseEnter={() => setFoco(s.id)}
              onMouseLeave={() => setFoco((v) => (v === s.id ? null : v))}
              onClick={() => setFoco((v) => (v === s.id ? null : s.id))}
              aria-current={comFoco ? "true" : undefined}
            >
              <div className="servico-arte">
                {s.imagem ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.imagem} alt={s.nome} loading="lazy" />
                ) : (
                  <div className="arte-vazia">
                    <IconeImagem tamanho={22} />
                    <small>a arte entra pelo painel</small>
                  </div>
                )}
                <span className="servico-preco">{dinheiro(s.preco)}</span>
                {marcado ? <span className="servico-selo"><IconeCheck tamanho={13} /> no pedido</span> : null}
              </div>

              <div className="servico-corpo">
                <b>{s.nome}</b>
                <p>{s.descricao}</p>

                <div className="servico-acoes">
                  <button
                    className={`botao pequeno ${marcado ? "claro" : "acento"}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      alternar(s.id);
                    }}
                    aria-pressed={marcado}
                  >
                    {marcado ? (
                      <>
                        <IconeCheck tamanho={14} /> adicionado
                      </>
                    ) : (
                      <>
                        <IconeMais tamanho={14} /> adicionar
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {visiveis.length === 0 ? <div className="aviso">Nenhum serviço nesta categoria.</div> : null}

      <div className="barra-pedido">
        <div>
          <b>{adicionados.length}</b>{" "}
          {adicionados.length === 1 ? "serviço escolhido" : "serviços escolhidos"}
          <span className="fraco"> — o valor aparece na montagem</span>
        </div>
        <Link
          className={`botao ${adicionados.length ? "acento" : "claro"}`}
          href={
            adicionados.length
              ? `/montar?servicos=${encodeURIComponent(adicionados.join(","))}`
              : "/montar"
          }
        >
          ir para a montagem
        </Link>
      </div>
    </>
  );
}
