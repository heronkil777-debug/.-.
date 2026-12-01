"use client";

import { useMemo, useState } from "react";

import { casa, linkZap, servicos } from "@/lib/estudio";

type Props = {
  /** serviço pré-selecionado, quando o cliente vem do card de um serviço */
  inicial?: string;
};

export function Agendar({ inicial }: Props) {
  const [servico, setServico] = useState<string | null>(
    servicos.find((s) => s.id === inicial)?.nome ?? null,
  );
  const [modelo, setModelo] = useState("");
  const [ano, setAno] = useState("");
  const [quer, setQuer] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [tentou, setTentou] = useState(false);

  const pronto = useMemo(() => {
    return (
      servico !== null &&
      modelo.trim().length > 1 &&
      /^\d{4}$/.test(ano.trim()) &&
      quer.trim().length > 3 &&
      nome.trim().length > 1 &&
      telefone.replace(/\D/g, "").length >= 10
    );
  }, [servico, modelo, ano, quer, nome, telefone]);

  const mensagem = [
    `Oi, Caio. Quero agendar no ${casa.nome}.`,
    "",
    `Serviço: ${servico ?? "—"}`,
    `Carro: ${modelo || "—"} ${ano}`,
    `O que eu quero: ${quer || "—"}`,
    "",
    `Nome: ${nome || "—"}`,
    `Telefone: ${telefone || "—"}`,
  ].join("\n");

  const faltando = !servico
    ? "o serviço"
    : modelo.trim().length < 2
      ? "o modelo do carro"
      : !/^\d{4}$/.test(ano.trim())
        ? "o ano com 4 dígitos"
        : quer.trim().length < 4
          ? "o que você quer fazer"
          : nome.trim().length < 2
            ? "seu nome"
            : "um telefone com DDD";

  return (
    <div className="form-card" id="formulario">
      <div className="campo">
        <span className="campo-rotulo">o que você quer fazer</span>
        <div className="servicos-opcoes">
          {servicos.map((s) => (
            <button
              key={s.id}
              type="button"
              className="opcao"
              aria-pressed={servico === s.nome}
              onClick={() => setServico(s.nome)}
            >
              {s.nome}
            </button>
          ))}
          <button
            type="button"
            className="opcao"
            aria-pressed={servico === "Não sei ainda"}
            onClick={() => setServico("Não sei ainda")}
          >
            Não sei ainda
          </button>
        </div>
      </div>

      <div className="campo linha-dupla">
        <div>
          <label className="campo-rotulo" htmlFor="modelo">
            modelo do carro
          </label>
          <input
            id="modelo"
            className="entrada"
            type="text"
            autoComplete="off"
            placeholder="Ex.: Macan, 911, X5"
            value={modelo}
            onChange={(e) => setModelo(e.target.value)}
          />
        </div>
        <div>
          <label className="campo-rotulo" htmlFor="ano">
            ano
          </label>
          <input
            id="ano"
            className="entrada num"
            type="text"
            inputMode="numeric"
            maxLength={4}
            placeholder="2021"
            value={ano}
            onChange={(e) => setAno(e.target.value.replace(/\D/g, "").slice(0, 4))}
          />
        </div>
      </div>

      <div className="campo">
        <label className="campo-rotulo" htmlFor="quer">
          o que o carro está precisando
        </label>
        <textarea
          id="quer"
          className="area"
          placeholder="Ex.: pintura com swirl do posto, banco do motorista encardido, quero proteger antes da viagem."
          value={quer}
          onChange={(e) => setQuer(e.target.value)}
        />
      </div>

      <div className="campo linha-dupla">
        <div>
          <label className="campo-rotulo" htmlFor="nome">
            seu nome
          </label>
          <input
            id="nome"
            className="entrada"
            type="text"
            autoComplete="name"
            placeholder="Como eu te chamo"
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
            className="entrada num"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(18) 9····-····"
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
          />
        </div>
      </div>

      <p className="texto-ajuda">
        Sem cadastro, sem senha, sem newsletter. O formulário abre o WhatsApp com
        o pedido escrito — eu respondo com a data e o valor fechado.
      </p>

      {tentou && !pronto && <p className="erro">Falta {faltando}.</p>}

      <a
        className="botao botao--largo acoes--apertado"
        href={pronto ? linkZap(mensagem) : "#formulario"}
        target={pronto ? "_blank" : undefined}
        rel="noopener noreferrer"
        aria-disabled={!pronto}
        onClick={(e) => {
          if (!pronto) {
            e.preventDefault();
            setTentou(true);
          }
        }}
        style={
          pronto
            ? { marginTop: "1.1rem" }
            : { marginTop: "1.1rem", opacity: 0.55 }
        }
      >
        mandar para o whatsapp
      </a>
    </div>
  );
}
