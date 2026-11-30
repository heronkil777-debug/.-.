"use client";

import { useState } from "react";
import {
  linkReserva,
  lugaresLivres,
  reserva,
  temLugar,
  turnos,
  dataDeHoje,
} from "@/lib/balcao";

/**
 * Reserva sem cadastro: escolhe quantas pessoas e o horário, e o
 * WhatsApp abre com o pedido escrito. Nada de formulário com nome,
 * e-mail e telefone para depois alguém ligar.
 */
export function Reserva() {
  const [pessoas, setPessoas] = useState(1);
  const [horario, setHorario] = useState<string | null>(null);

  if (!temLugar) {
    return (
      <div className="reserva-card">
        <p className="hoje-nota" style={{ marginTop: 0 }}>
          Hoje o balcão está cheio. As reservas de amanhã abrem às 10h — me
          chama no WhatsApp que eu te aviso quando liberar.
        </p>
        <a
          className="botao botao--largo"
          href={`https://wa.me/5511912345678?text=${encodeURIComponent(
            "Oi, Tomo. Balcão cheio hoje — me avisa quando abrir reserva?",
          )}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          me avisa no whatsapp
        </a>
      </div>
    );
  }

  const maxPessoas = Math.min(reserva.maxPessoas, lugaresLivres);

  return (
    <div className="reserva-card">
      <div className="campo">
        <span className="campo-rotulo">quantas pessoas</span>
        <div className="pessoas">
          {Array.from({ length: reserva.maxPessoas }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className="pessoa-botao"
              aria-pressed={pessoas === n}
              disabled={n > maxPessoas}
              onClick={() => setPessoas(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="campo">
        <span className="campo-rotulo">horário de entrada</span>
        <div className="horarios">
          {turnos.map((h) => (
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

      <div className="campo">
        {horario ? (
          <a
            className="botao botao--largo"
            href={linkReserva(pessoas, horario)}
            target="_blank"
            rel="noopener noreferrer"
          >
            reservar {pessoas} {pessoas === 1 ? "lugar" : "lugares"} às {horario}
          </a>
        ) : (
          <button className="botao botao--largo botao--off" type="button" disabled>
            escolhe o horário
          </button>
        )}
        <p className="reserva-aviso">
          Abre o WhatsApp com a reserva escrita. Eu confirmo na hora.{" "}
          {maxPessoas < reserva.maxPessoas
            ? `Hoje cabem ${maxPessoas} por reserva — o resto do balcão está ocupado.`
            : `Até ${reserva.maxPessoas} pessoas por reserva, ${reserva.antecedencia}.`}
        </p>
      </div>

      <input type="hidden" value={dataDeHoje} readOnly />
    </div>
  );
}
