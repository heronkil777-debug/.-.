"use client";

import { useMemo, useState } from "react";
import {
  burger,
  linkZap,
  horariosDeRetirada,
  linkPedido,
  precoBRL,
  restam,
  temHoje,
  lotePorNoite,
  dataDaNoite,
  abreAs,
} from "@/lib/noite";
import { IconeZap } from "./IconeZap";

/**
 * Pedir antes de acabar: escolhe quantos e a hora da retirada, e o
 * WhatsApp abre com o pedido já escrito. Sem cadastro, sem carrinho.
 * Quando o lote esgota, a seção inteira vira a comanda carimbada.
 */
export function Pedido() {
  const [quantos, setQuantos] = useState(1);
  const [horario, setHorario] = useState<string | null>(null);

  const maximo = Math.max(1, Math.min(restam, 6));
  const total = useMemo(() => precoBRL(quantos * burger.preco), [quantos]);

  if (!temHoje) {
    return (
      <div className="pedido esgotado">
        <div className="pedido-card">
          {/* a comanda de hoje, já riscada */}
          <div className="pedido-riscado" aria-hidden="true">
            <div className="pedido-bloco">
              <span className="pedido-rotulo">quantos</span>
              <div className="contador">
                <button type="button" tabIndex={-1} disabled>−</button>
                <span className="contador-valor">1</span>
                <button type="button" tabIndex={-1} disabled>+</button>
              </div>
            </div>
            <div className="pedido-bloco">
              <span className="pedido-rotulo">horário de retirada</span>
              <div className="horarios">
                {horariosDeRetirada.slice(0, 4).map((h) => (
                  <span key={h} className="horario">{h}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="carimbo" role="status">
            encerrado por hoje
            <small>lote de {lotePorNoite} esgotado</small>
          </div>
        </div>

        <p className="esgotado-aviso">
          O lote de {dataDaNoite} acabou. A próxima chapa acende na quinta,{" "}
          {abreAs}. Se quiser que eu te avise quando abrir, me chama no{" "}
          <a href={linkZap("Oi, Léo. Me avisa quando a chapa acender de novo?")} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>{" "}
          — sem lista, sem spam, é só eu escrevendo.
        </p>
      </div>
    );
  }

  return (
    <div className="pedido">
      <div className="pedido-card">
        <div className="pedido-bloco">
          <span className="pedido-rotulo">quantos</span>
          <div className="contador">
            <button
              type="button"
              onClick={() => setQuantos((q) => Math.max(1, q - 1))}
              disabled={quantos <= 1}
              aria-label="um a menos"
            >
              −
            </button>
            <span className="contador-valor" aria-live="polite">
              {quantos}
            </span>
            <button
              type="button"
              onClick={() => setQuantos((q) => Math.min(maximo, q + 1))}
              disabled={quantos >= maximo}
              aria-label="um a mais"
            >
              +
            </button>
          </div>
          <p className="contador-total">
            {quantos} × {precoBRL(burger.preco)} = <strong>{total}</strong>
            {maximo < 6 && (
              <>
                {" "}· máx. {maximo} por pessoa nesta noite
              </>
            )}
          </p>
        </div>

        <div className="pedido-bloco">
          <span className="pedido-rotulo">horário de retirada</span>
          <div className="horarios">
            {horariosDeRetirada.map((h) => (
              <button
                key={h}
                type="button"
                className="horario"
                aria-pressed={horario === h}
                onClick={() => setHorario(h)}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        {horario ? (
          <a
            className="zap"
            href={linkPedido(quantos, horario)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconeZap /> mandar o pedido pra {horario}
          </a>
        ) : (
          <button className="zap zap--off" type="button" disabled>
            escolhe um horário de retirada
          </button>
        )}
        <p className="zap-nota">
          Abre o WhatsApp com o pedido escrito. Léo confirma e você retira no
          balcão. Se não responder em 10 min, a chapa está cheia — tenta outro
          horário.
        </p>
      </div>
    </div>
  );
}
