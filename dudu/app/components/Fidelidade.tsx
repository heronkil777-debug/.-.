"use client";

import { useState } from "react";
import { banco } from "@/lib/banco";
import { casa, precoBRL, soDigitos, telefoneBonito } from "@/lib/loja";

export default function Fidelidade() {
  const [telefone, setTelefone] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const [r, setR] = useState<{ selos: number; resgatados: number; nome: string } | null>(null);

  async function consultar(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    if (soDigitos(telefone).length < 10) {
      setErro("Digita o WhatsApp com DDD.");
      return;
    }
    setCarregando(true);
    try {
      const res = await banco.selos(telefone);
      setR(res);
    } catch {
      setErro("Não consegui consultar agora. Tenta em um minutinho.");
    } finally {
      setCarregando(false);
    }
  }

  const selos = r?.selos ?? 0;
  const total = casa.fidelidade.meta;

  return (
    <div className="fidelidade">
      <span className="olho">Fidelidade do Du</span>
      <h2>
        A cada {total} lanches, <br />
        {casa.fidelidade.premio}.
      </h2>
      <p>
        Sem cartãozinho de papel que some na carteira, sem cadastro. Cada lanche do pedido entra como
        um selo no seu WhatsApp. Quando fecha {total}, o próximo lanche sai por conta da casa.
      </p>

      <div className="selos" aria-label={r ? `${selos} de ${total} selos` : `Cartela de ${total} selos`}>
        {Array.from({ length: total }).map((_, i) => (
          <span
            key={i}
            className="selo"
            data-cheio={i < selos ? "sim" : "nao"}
            data-premio={i === total - 1 && selos < total ? "sim" : "nao"}
          >
            {i + 1}
          </span>
        ))}
      </div>

      <form className="consulta" onSubmit={consultar}>
        <label htmlFor="tel-fid" className="sr-only">
          Seu WhatsApp
        </label>
        <input
          id="tel-fid"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
          placeholder="Seu WhatsApp com DDD"
          inputMode="tel"
          aria-label="Seu WhatsApp com DDD"
        />
        <button type="submit" className="botao botao-brasa" disabled={carregando}>
          {carregando ? "vendo…" : "ver meus selos"}
        </button>
      </form>

      {erro && <p className="resultado-selos">{erro}</p>}

      {r && (
        <div className="resultado-selos" role="status">
          {r.selos === 0 && r.resgatados === 0 ? (
            <>Ainda não achei pedido nesse número. Faz o primeiro pedido aqui no site que a cartela começa.</>
          ) : (
            <>
              <strong>
                {r.nome ? `${r.nome.split(" ")[0]}, ` : ""}
                {r.selos} {r.selos === 1 ? "selo" : "selos"} na cartela.
              </strong>{" "}
              {r.selos >= total - 1
                ? "Falta pouco: pede o próximo lanche que o brinde já vem."
                : `Faltam ${total - r.selos} lanches pro seu brinde.`}
              {r.resgatados > 0 && (
                <>
                  {" "}
                  Você já ganhou {r.resgatados} {r.resgatados === 1 ? "brinde" : "brindes"} aqui
                  ({telefoneBonito(telefone)}).
                </>
              )}
            </>
          )}
        </div>
      )}

      <p className="micro" style={{ textAlign: "left", marginTop: "1rem", color: "rgba(26,13,12,0.55)" }}>
        Os selos entram quando o pedido é anotado pelo site. Lanche grátis é só o lanche — batata e
        bebida ficam por fora. Cartela vale por telefone.
      </p>
    </div>
  );
}
