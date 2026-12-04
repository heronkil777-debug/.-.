import Link from "next/link";
import { exigirMestre } from "@/lib/sessao";
import { acervoDoMestre } from "@/lib/dados";
import { derivados } from "@/lib/regras";
import { Casca } from "@/lib/vista/Casca";
import { NovaFicha } from "@/lib/vista/NovaFicha";
import { CodigoDoJogador } from "@/lib/vista/CodigoDoJogador";
import { ApagarFicha } from "@/lib/vista/ApagarFicha";

export const dynamic = "force-dynamic";

export default async function Fichas() {
  const campanha = await exigirMestre();
  const a = await acervoDoMestre(campanha.id);

  return (
    <Casca papel="mestre" titulo="Fichas" acoes={<NovaFicha />}>
      <div className="cartao" style={{ marginBottom: "0.7rem" }}>
        <p className="fraco" style={{ fontSize: "0.85rem" }}>
          Cada jogador entra pelo código da própria ficha. Manda o link no grupo: ninguém precisa
          criar conta. Aqui você abre, confere e corrige qualquer ficha se precisar.
        </p>
      </div>

      <div className="grade grade-3">
        {a.personagens.map((p) => {
          const d = derivados(p);
          const pv = p.pv_atual ?? d.pvMax;
          return (
            <div className="cartao" key={p.id}>
              <div className="entre linha" style={{ alignItems: "flex-start" }}>
                <div style={{ minWidth: 0 }}>
                  <Link
                    href={`/m/fichas/${p.id}`}
                    style={{
                      fontSize: "1.05rem",
                      fontWeight: 700,
                      textDecoration: "none",
                      color: "inherit",
                      display: "block",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {p.nome}
                  </Link>
                  <div className="fraco" style={{ fontSize: "0.78rem" }}>
                    {p.jogador || "sem jogador"} · {p.classe} · NEX {p.nex}%
                    {p.trilha ? ` · trilha: ${p.trilha}` : ""}
                  </div>
                  {p.nex >= 10 && !p.trilha ? (
                    <div className="etiqueta amarelo" style={{ marginTop: "0.25rem" }}>
                      trilha em aberto ({p.nex}%)
                    </div>
                  ) : null}
                </div>
                <Link className="botao pequeno" href={`/m/fichas/${p.id}`}>
                  abrir
                </Link>
              </div>

              <div className="linha" style={{ marginTop: "0.45rem", gap: "0.35rem" }}>
                <span className="etiqueta verm">{pv}/{d.pvMax} PV</span>
                <span className="etiqueta azul">{p.pe_atual ?? d.peMax}/{d.peMax} PE</span>
                <span className="etiqueta verde">{p.san_atual ?? d.sanMax}/{d.sanMax} SAN</span>
                <span className="etiqueta amarelo">Def {d.defesa}</span>
              </div>

              <div className="entre linha" style={{ marginTop: "0.2rem", alignItems: "center" }}>
                <CodigoDoJogador codigo={p.codigo} nome={p.nome} />
                <ApagarFicha id={p.id} nome={p.nome} />
              </div>
            </div>
          );
        })}
      </div>

      {a.personagens.length === 0 ? (
        <div className="vazio">
          Nenhuma ficha ainda. Use <b>nova ficha</b> para o primeiro agente — ou deixe o próprio
          jogador criar e você só confere depois.
        </div>
      ) : null}
    </Casca>
  );
}
