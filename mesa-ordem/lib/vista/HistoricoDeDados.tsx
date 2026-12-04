import type { Rolagem } from "../tipos";

/**
 * O histórico da sessão, como o mestre vê no painel. Serve para a aba Dados
 * também: quem rola perícia pelo celular aparece aqui na hora, sem precisar
 * perguntar "quanto deu?".
 */
export function HistoricoDeDados({
  rolagens,
  quantas = 12,
}: {
  rolagens: Rolagem[];
  quantas?: number;
}) {
  return (
    <div className="cartao">
      <div className="cartao-titulo">
        <h2>Últimos dados</h2>
        <span className="fraco" style={{ fontSize: "0.78rem" }}>
          todo mundo vê
        </span>
      </div>

      {rolagens.length ? (
        <div>
          {rolagens.slice(0, quantas).map((r) => (
            <div className="rolagem" key={r.id}>
              <span className="quem">{r.quem}</span>
              <span className="detalhe">
                {r.rotulo} · {r.detalhe}
              </span>
              <span className="total">{r.total}</span>
            </div>
          ))}
        </div>
      ) : (
        <div className="vazio">nenhuma rolagem ainda nesta sessão</div>
      )}
    </div>
  );
}
