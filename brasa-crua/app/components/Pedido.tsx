"use client";

import { useMemo, useState } from "react";

import {
  brasa,
  casa,
  cortes,
  linkZap,
  precoBRL,
  temBrasa,
} from "@/lib/brasa";

/** Horário de retirada em minutos desde a abertura (12h). */
const HORARIOS = [
  "12:00", "12:30", "13:00", "13:30", "14:00", "14:30", "15:00", "15:30",
  "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00", "19:30",
  "20:00", "20:30", "21:00", "21:30",
];

/** Prazo mínimo de 1 hora entre agora e a retirada. */
const AGORA = brasa.atualizado; // "13h05" no dado — convertido abaixo

function minutosDe(hora: string): number {
  const [h, m] = hora.replace("h", ":").split(":").map(Number);
  return h * 60 + m;
}

/** Primeiro horário permitido: agora + 60 min, arredondado para a próxima meia hora. */
const primeiroPermitido = (() => {
  const minimo = minutosDe(AGORA) + 60;
  return Math.ceil(minimo / 30) * 30;
})();

export function Pedido() {
  const [corteId, setCorteId] = useState(cortes[0].id);
  const [opcaoIdx, setOpcaoIdx] = useState(0);
  const [horario, setHorario] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [tentou, setTentou] = useState(false);

  const corte = cortes.find((c) => c.id === corteId) ?? cortes[0];
  const opcao = corte.opcoes[Math.min(opcaoIdx, corte.opcoes.length - 1)];

  const links = useMemo(
    () =>
      HORARIOS.map((h) => ({
        hora: h,
        livre: minutosDe(h) >= primeiroPermitido,
      })),
    [],
  );

  const pronto = Boolean(horario) && nome.trim().length > 1 && telefone.replace(/\D/g, "").length >= 10;

  const mensagem = [
    `Oi, Dedé. Quero fazer pedido antecipado na ${casa.nome}.`,
    "",
    `Corte: ${corte.nome} — ${opcao.rotulo} (${precoBRL(opcao.centavos)})`,
    `Retirada: ${horario ?? "—"}`,
    `Nome: ${nome || "—"}`,
    `Telefone: ${telefone || "—"}`,
    "",
    "Tô ciente das regras: ponto não muda, reserva só vale paga e cancelamento até 2h antes.",
  ].join("\n");

  if (!temBrasa) {
    return (
      <div className="pedido-card">
        <p className="campo-rotulo" style={{ marginBottom: "0.4rem" }}>
          pedido antecipado fechado
        </p>
        <p style={{ margin: 0, color: "var(--guardanapo-suave)" }}>
          A carne acabou. A próxima leva sai às {brasa.proximaLeva} — o pedido
          antecipado reabre junto.
        </p>
      </div>
    );
  }

  return (
    <div className="pedido-card">
      {/* corte */}
      <div className="campo">
        <span className="campo-rotulo">1. o corte</span>
        <div className="opcoes">
          {cortes.map((c) => (
            <button
              key={c.id}
              type="button"
              className="opcao"
              aria-pressed={c.id === corteId}
              onClick={() => {
                setCorteId(c.id);
                setOpcaoIdx(0);
              }}
            >
              {c.nome}
            </button>
          ))}
        </div>
      </div>

      {/* peso */}
      <div className="campo">
        <span className="campo-rotulo">2. o peso</span>
        <div className="opcoes">
          {corte.opcoes.map((o, i) => (
            <button
              key={o.rotulo}
              type="button"
              className="opcao"
              aria-pressed={i === Math.min(opcaoIdx, corte.opcoes.length - 1)}
              onClick={() => setOpcaoIdx(i)}
            >
              {o.rotulo}
              <small>{precoBRL(o.centavos)}</small>
            </button>
          ))}
        </div>
      </div>

      {/* horário */}
      <div className="campo">
        <span className="campo-rotulo">
          3. hora da retirada · mínimo 1h de antecedência
        </span>
        <div className="opcoes">
          {links.map(({ hora, livre }) => (
            <button
              key={hora}
              type="button"
              className="opcao"
              aria-pressed={hora === horario}
              disabled={!livre}
              onClick={() => setHorario(hora)}
            >
              {hora}
            </button>
          ))}
        </div>
      </div>

      {/* quem retira */}
      <div className="campo linha-dupla">
        <div>
          <label className="campo-rotulo" htmlFor="nome">
            4. seu nome
          </label>
          <input
            id="nome"
            className="texto-entrada"
            type="text"
            autoComplete="name"
            placeholder="Como eu te chamo no balcão"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
        </div>
        <div>
          <label className="campo-rotulo" htmlFor="telefone">
            telefone
          </label>
          <input
            id="telefone"
            className="texto-entrada"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(18) 9····-····"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
        </div>
      </div>

      <p className="pedido-resumo">
        {horario ? (
          <>
            <b>
              {corte.nome} · {opcao.rotulo}
            </b>{" "}
            — {precoBRL(opcao.centavos)}, retirada às <b>{horario}</b>.
            {nome.trim() && <> Em nome de {nome.trim()}.</>}
          </>
        ) : (
          "Escolhe o horário para eu montar o pedido."
        )}
      </p>

      {tentou && !pronto && (
        <p className="pedido-erro">
          Falta {!horario ? "o horário" : !nome.trim() ? "o seu nome" : "um telefone com DDD"} —
          sem isso eu não consigo separar a peça.
        </p>
      )}

      <a
        className="botao botao--largo"
        href={pronto ? linkZap(mensagem) : "#pedido"}
        target={pronto ? "_blank" : undefined}
        rel="noopener noreferrer"
        aria-disabled={!pronto}
        onClick={(e) => {
          if (!pronto) {
            e.preventDefault();
            setTentou(true);
          }
        }}
        style={pronto ? undefined : { opacity: 0.55 }}
      >
        mandar pedido no whatsapp
      </a>

      <p
        style={{
          margin: "0.7rem 0 0",
          fontSize: "0.82rem",
          color: "var(--guardanapo-fraco)",
          textAlign: "center",
        }}
      >
        Abre o WhatsApp com o pedido escrito. A peça só fica separada depois do
        pagamento.
      </p>
    </div>
  );
}
