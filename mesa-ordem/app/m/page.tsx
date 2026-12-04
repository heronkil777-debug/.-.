import Link from "next/link";
import { exigirMestre } from "@/lib/sessao";
import { acervoDoMestre } from "@/lib/dados";
import { derivados } from "@/lib/regras";
import { Casca } from "@/lib/vista/Casca";
import { CodigoDoMestre } from "@/lib/vista/CodigoDoMestre";
import { PainelDaCena } from "@/lib/vista/PainelDaCena";

export const dynamic = "force-dynamic";

export default async function PainelDoMestre() {
  const campanha = await exigirMestre();
  const a = await acervoDoMestre(campanha.id);

  const combate = a.combate;
  const naOrdem = combate
    ? a.participantes
    : a.personagens.map((p) => ({ nome: p.nome, pv: p.pv_atual, pv_max: derivados(p).pvMax, personagem_id: p.id }));

  // a vida do grupo é só dos agentes; inimigo na ordem não entra na conta
  const doGrupo = (naOrdem as { pv?: number | null; pv_max?: number | null; inimigo?: boolean }[]).filter(
    (x) => !x.inimigo,
  );
  const totalPv = doGrupo.reduce((soma, x) => soma + (x.pv ?? 0), 0);
  const totalMax = doGrupo.reduce((soma, x) => soma + (x.pv_max ?? 1), 0);

  return (
    <Casca papel="mestre" titulo="Mesa" acoes={<CodigoDoMestre />}>
      {/* linha de estado da sessão */}
      <div className="grade grade-4">
        <div className="cartao">
          <div className="minusculo">grupo</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 750 }}>{a.personagens.length}</div>
          <div className="fraco" style={{ fontSize: "0.78rem" }}>agentes na mesa</div>
        </div>

        <div className="cartao">
          <div className="minusculo">vida do grupo</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 750 }}>
            {totalPv}
            <span className="fraco" style={{ fontSize: "0.9rem", fontWeight: 500 }}> / {totalMax}</span>
          </div>
          <div className="barra" style={{ marginTop: "0.35rem" }}>
            <i
              style={{
                display: "block",
                height: 6,
                borderRadius: 3,
                background: "var(--tinta)",
                width: `${totalMax ? Math.min(100, (totalPv / totalMax) * 100) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="cartao">
          <div className="minusculo">combate</div>
          <div style={{ fontSize: "1.15rem", fontWeight: 700, marginTop: "0.15rem" }}>
            {combate ? `rodada ${combate.rodada}` : "fora de combate"}
          </div>
          <Link href="/m/combate" className="fraco" style={{ fontSize: "0.8rem" }}>
            {combate ? "abrir o rastreador →" : "começar um combate →"}
          </Link>
        </div>

        <div className="cartao">
          <div className="minusculo">na mão</div>
          <div className="linha" style={{ gap: "0.4rem", marginTop: "0.25rem" }}>
            <span className="etiqueta">{a.npcs.length} NPCs</span>
            <span className="etiqueta">{a.ameacas.length} ameaças</span>
          </div>
          <div className="linha" style={{ gap: "0.4rem", marginTop: "0.3rem" }}>
            <span className="etiqueta">{a.handouts.length} handouts</span>
            <span className="etiqueta">{a.mapas.length} mapas</span>
          </div>
        </div>
      </div>

      <div className="grade grade-2" style={{ marginTop: "0.7rem" }}>
        {/* quem está na mesa */}
        <div className="cartao">
          <div className="cartao-titulo">
            <h2>Quem está na mesa</h2>
            <Link href="/m/fichas" className="fraco" style={{ fontSize: "0.8rem" }}>
              ver todas →
            </Link>
          </div>

          <div className="lista">
            {a.personagens.map((p) => {
              const d = derivados(p);
              const pv = p.pv_atual ?? d.pvMax;
              const pct = Math.min(100, (pv / d.pvMax) * 100);
              return (
                <Link
                  key={p.id}
                  href={`/m/fichas/${p.id}`}
                  className="item-lista"
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div className="nome">
                    <b>{p.nome}</b>
                    <span>
                      {p.jogador || "sem jogador"} · {p.classe} · NEX {p.nex}%
                    </span>
                  </div>
                  <div style={{ width: "5.5rem" }}>
                    <div className="fraco" style={{ fontSize: "0.72rem", textAlign: "right" }}>
                      {pv}/{d.pvMax} PV
                    </div>
                    <div className="barra">
                      <i
                        style={{
                          display: "block",
                          height: 5,
                          borderRadius: 3,
                          background: pct < 30 ? "var(--amarelo)" : "var(--verde)",
                          width: `${pct}%`,
                        }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
            {a.personagens.length === 0 ? (
              <div className="vazio">
                ninguém na mesa ainda. <Link href="/m/fichas">criar a primeira ficha</Link>
              </div>
            ) : null}
          </div>
        </div>

        <div>
          {/* vida/esforço/sanidade na mão, sem abrir a ficha de ninguém */}
          <div className="cartao">
            <div className="cartao-titulo">
              <h2>Na hora do susto</h2>
              <span className="fraco" style={{ fontSize: "0.78rem" }}>
                vida · esforço · sanidade
              </span>
            </div>
            <PainelDaCena
              fichas={a.personagens.map((p) => {
                const d = derivados(p);
                return { ...p, derivados: { pvMax: d.pvMax, peMax: d.peMax, sanMax: d.sanMax } };
              })}
            />
          </div>

          {/* últimos dados */}
          <div className="cartao">
            <div className="cartao-titulo">
              <h2>Últimos dados</h2>
              <Link href="/m/dados" className="fraco" style={{ fontSize: "0.8rem" }}>
                rolar →
              </Link>
            </div>
            {a.rolagens.length ? (
              <div>
                {a.rolagens.slice(0, 8).map((r) => (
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

          {/* atalhos do meio da sessão */}
          <div className="cartao" style={{ marginTop: "0.7rem" }}>
            <div className="cartao-titulo">
              <h2>Na hora do aperto</h2>
            </div>
            <div className="linha">
              <Link className="botao" href="/m/npcs">quem é esse NPC?</Link>
              <Link className="botao" href="/m/ameacas">ficha da ameaça</Link>
              <Link className="botao" href="/m/handouts">mostrar pista</Link>
              <Link className="botao" href="/m/mapas">medir distância</Link>
            </div>
            <p className="fraco" style={{ fontSize: "0.8rem", marginTop: "0.5rem" }}>
              Tudo abre em uma tela só, sem menu escondido: você acha no meio da cena.
            </p>
          </div>
        </div>
      </div>
    </Casca>
  );
}
