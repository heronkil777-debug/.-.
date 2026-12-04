"use client";

import { useState } from "react";

/**
 * O código do mestre mora atrás de uma tela só dele.
 *
 * Motivo: o código do mestre abre a mesa inteira, e o de jogador abre uma ficha
 * — se os dois forem parecidos e ficarem na mesma tela, uma colagem errada no
 * grupo da madrugada entrega o comando da mesa. Então:
 *   - formato diferente: MESTRE-XXXX-XXXX (maiúsculo, com hífen, caixa alta)
 *     contra as seis letras minúsculas sem enfeite do código de ficha;
 *   - tela separada, com aviso, e o botão de copiar só depois de uma
 *     confirmação explícita de que é o código de mestre.
 */
export function CodigoDoMestre() {
  const [aberto, setAberto] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [copiado, setCopiado] = useState("");

  async function abrir() {
    setAberto(true);
    setCopiando("");
    if (codigo) return;
    setCarregando(true);
    try {
      const j = await fetch("/api/mesa").then((x) => x.json());
      setCodigo(j?.acervo?.campanha?.codigo_mestre ?? "");
    } finally {
      setCarregando(false);
    }
  }

  function setCopiando(v: string) {
    setCopiado(v);
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado("codigo");
      setConfirmando(false);
      setTimeout(() => setCopiado(""), 2000);
    } catch {
      setCopiado("falhou");
    }
  }

  return (
    <>
      {/* o botão já é vermelho e diz o que é; não se confunde com "copiar link" */}
      <button className="mestre-chave" onClick={abrir}>
        <span className="mestre-chave-selo">mestre</span>
        código da mesa
      </button>

      {aberto ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="código do mestre"
          onClick={() => setAberto(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(27,26,23,0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 60,
            padding: "1rem",
          }}
        >
          <div
            className="cartao chave-cartao"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "27rem", width: "100%" }}
          >
            <div className="chave-topo">
              <span className="chave-selo">código do mestre</span>
              <span className="fraco" style={{ fontSize: "0.78rem" }}>
                abre a mesa inteira
              </span>
            </div>

            <div className="codigo-mestre">{carregando ? "…" : codigo || "—"}</div>

            <p className="fraco" style={{ fontSize: "0.84rem", marginTop: "0.55rem" }}>
              Este é o <b>seu</b> código: com ele qualquer pessoa vê e edita todas as fichas. Não
              mande no grupo. O que vai para os jogadores é o código de cada ficha (aba{" "}
              <b>Fichas</b>) ou o convite para criar a própria ficha.
            </p>

            {confirmando ? (
              <div className="aviso erro" style={{ marginTop: "0.7rem" }}>
                <p style={{ fontWeight: 650, marginBottom: "0.35rem" }}>
                  Isso aqui é o SEU código de mestre. Tem certeza que quer copiar?
                </p>
                <p style={{ fontSize: "0.82rem", marginBottom: "0.5rem" }}>
                  Se colar isso no grupo, quem receber entra na mesa como mestre.
                </p>
                <div className="linha">
                  <button className="perigo" onClick={() => void copiar()}>
                    sim, é o meu código de mestre
                  </button>
                  <button className="pequeno" onClick={() => setConfirmando(false)}>
                    deixa, não vou colar
                  </button>
                </div>
              </div>
            ) : (
              <div className="linha" style={{ marginTop: "0.7rem" }}>
                <button className="perigo" onClick={() => setConfirmando(true)}>
                  {copiado === "codigo"
                    ? "copiado"
                    : copiado === "falhou"
                      ? "não deu para copiar — selecione à mão"
                      : "copiar código de mestre"}
                </button>
                <button className="pequeno" onClick={() => setAberto(false)}>
                  fechar
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
