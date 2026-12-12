"use client";

import { useState } from "react";
import type { Pagamento } from "../conteudo";
import { dinheiro } from "../pedido";
import { IconeCheck, IconeCopiar } from "./Icones";
import { QrPix } from "./QrPix";

/** Pix + condições. O QR é desenhado a partir da chave cadastrada no painel. */
export function PagamentoTela({
  pagamento,
  exemplo,
}: {
  pagamento: Pagamento;
  exemplo: number;
}) {
  const [copiado, setCopiado] = useState(false);
  const chaveUtil = Boolean(pagamento.chave) && pagamento.chave !== "troque-esta-chave-no-painel";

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
        <div className="minusculo">pix</div>
        <h2 style={{ fontSize: "1.4rem", marginBottom: "0.3rem" }}>Como pagar</h2>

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
          Exemplo com {dinheiro(exemplo)}. O valor real é o que aparece na sua montagem.
        </p>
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
            comCodigo
          />
        )}
        <p className="fraco" style={{ fontSize: "0.8rem", textAlign: "center" }}>
          Aponte a câmera do banco ou copie a chave ao lado.
        </p>
      </div>
    </div>
  );
}
