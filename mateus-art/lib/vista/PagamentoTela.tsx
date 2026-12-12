"use client";

import Link from "next/link";
import { useState } from "react";
import type { Pagamento } from "../conteudo";
import { dinheiro } from "../pedido";
import { IconeCheck, IconeCopiar } from "./Icones";
import { QrPix } from "./QrPix";

/** Pix + condições. O QR é desenhado a partir da chave cadastrada no painel. */
export function PagamentoTela({
  pagamento,
  exemplo,
  pedido,
}: {
  pagamento: Pagamento;
  exemplo: number;
  pedido: {
    total: number;
    entrada: number;
    restante: number;
    itens: number;
    modo: "entrada" | "inteiro";
    cliente: string;
  } | null;
}) {
  const [copiado, setCopiado] = useState(false);
  const chaveUtil = Boolean(pagamento.chave) && pagamento.chave !== "troque-esta-chave-no-painel";

  /* o valor que entra no código: metade ou total do pedido montado.
     sem pedido, o QR sai sem valor (o cliente digita no banco). */
  const valorCobrado = pedido ? (pedido.modo === "inteiro" ? pedido.total : pedido.entrada) : null;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(pagamento.chave);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2200);
    } catch {
      /* sem clipboard: a chave está na tela, dá para selecionar */
    }
  }

  return (
    <div className="pix">
      <div className="cartao pix-cartao">
        <div className="minusculo">chave pix</div>
        <h2 style={{ fontSize: "1.4rem", marginBottom: "0.3rem" }}>Pague pelo seu banco</h2>

        <div className="pix-chave">
          <span className="minusculo">chave {pagamento.tipoChave || "pix"}</span>
          <code>{chaveUtil ? pagamento.chave : "o Mateus ainda não cadastrou a chave"}</code>
          <button
            className={`botao pequeno ${copiado ? "claro" : "acento"}`}
            onClick={copiar}
            disabled={!chaveUtil}
          >
            {copiado ? (
              <>
                <IconeCheck tamanho={14} /> copiada
              </>
            ) : (
              <>
                <IconeCopiar tamanho={14} /> copiar chave
              </>
            )}
          </button>
        </div>

        <div className="pix-titular">
          <span className="fraco">titular</span>
          <b>{pagamento.titular}</b>
        </div>

        <p style={{ fontSize: "0.9rem", marginTop: "0.6rem" }}>{pagamento.instrucoes}</p>

        {pedido ? (
          <>
            <div className="pix-divisao">
              <div>
                <span className="fraco">você paga agora</span>
                <b>{dinheiro(valorCobrado ?? 0)}</b>
              </div>
              <div>
                <span className="fraco">
                  {pedido.modo === "inteiro" ? "na entrega" : `fica para a entrega`}
                </span>
                <b>{dinheiro(pedido.modo === "inteiro" ? 0 : pedido.restante)}</b>
              </div>
            </div>
            {pedido.cliente ? (
              <p style={{ fontSize: "0.82rem", margin: "0.15rem 0 0" }}>
                no nome de <b>{pedido.cliente}</b>
              </p>
            ) : null}
            <p className="fraco" style={{ fontSize: "0.78rem", marginTop: "0.3rem" }}>
              Pedido de {pedido.itens} {pedido.itens === 1 ? "item" : "itens"}, total{" "}
              {dinheiro(pedido.total)}.{" "}
              {pedido.modo === "inteiro"
                ? "Você escolheu pagar tudo agora."
                : "A outra metade é na entrega da arte. O QR ao lado já vem com esse valor."}
            </p>
            <Link className="fraco" style={{ fontSize: "0.78rem" }} href="/montar">
              ← mudar a escolha
            </Link>
          </>
        ) : (
          <>
            <div className="pix-divisao">
              <div>
                <span className="fraco">entrada (50%)</span>
                <b>{dinheiro(exemplo / 2)}</b>
              </div>
              <div>
                <span className="fraco">na entrega (50%)</span>
                <b>{dinheiro(exemplo / 2)}</b>
              </div>
            </div>
            <p className="fraco" style={{ fontSize: "0.78rem", marginTop: "0.3rem" }}>
              Exemplo com {dinheiro(exemplo)} — este QR não tem valor fixo, seu banco vai pedir
              quanto é. Para o valor sair pronto, monte o pedido primeiro.
            </p>
            <Link className="botao acento pequeno" href="/montar">
              montar meu pedido
            </Link>
          </>
        )}
      </div>

      <div className="cartao pix-qr">
        {/* imagem enviada pelo painel tem prioridade; sem ela, o QR sai da chave */}
        {pagamento.qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pagamento.qr} alt="QR code do Pix" />
        ) : (
          <QrPix
            chave={pagamento.chave}
            tipoChave={pagamento.tipoChave}
            titular={pagamento.titular}
            valor={valorCobrado}
            pagador={pedido?.cliente}
            comCodigo
          />
        )}
        <p className="fraco" style={{ fontSize: "0.8rem", textAlign: "center" }}>
          {valorCobrado
            ? `Este código já está com ${dinheiro(valorCobrado)} — abra o app do banco, escolha Pix, aponte a câmera e confirme.`
            : "Abra o app do seu banco, escolha Pix, aponte a câmera para o código — ou copie a chave ao lado."}{" "}
          O site não cobra nada: o dinheiro vai direto para a conta do Mateus.
        </p>
      </div>
    </div>
  );
}
