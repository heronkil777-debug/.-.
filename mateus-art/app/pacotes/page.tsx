import Link from "next/link";
import { lerConteudo } from "@/lib/dados";
import { dinheiro } from "@/lib/pedido";
import { Surgir } from "@/lib/vista/Surgir";
import { IconeCheck } from "@/lib/vista/Icones";

export const dynamic = "force-dynamic";

export default async function Pacotes() {
  const { pacotes } = await lerConteudo();

  return (
    <section className="secao">
      <div className="faixa">
        <Surgir>
          <div className="cabeca-pagina">
            <div className="minusculo">prontos para começar</div>
            <h1>Pacotes especiais</h1>
            <p className="fraco">
              Cada pacote já vem com um conjunto de itens. Você pode escolher um e ainda somar
              extras em cima — o site desconta o que o pacote já cobre.
            </p>
          </div>
        </Surgir>

        <div className="pacotes pacotes-grandes">
          {pacotes.map((p, i) => (
            <Surgir key={p.id} className={`pacote ${p.destaque ? "destaque" : ""}`} atraso={i * 90}>
              {p.destaque ? <span className="etiqueta acento">mais pedido</span> : null}

              {p.imagem ? (
                <div className="pacote-arte">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.imagem} alt={p.nome} loading="lazy" />
                </div>
              ) : null}

              <h3 style={{ fontSize: "1.35rem" }}>{p.nome}</h3>
              <div className="pacote-preco" style={{ fontSize: "2rem" }}>{dinheiro(p.preco)}</div>
              <p className="fraco" style={{ fontSize: "0.88rem" }}>{p.resumo}</p>

              <ul style={{ marginTop: "0.4rem" }}>
                {p.itens.map((it) => (
                  <li key={it} style={{ display: "flex", gap: "0.4rem", alignItems: "flex-start" }}>
                    <span style={{ color: "var(--verde)", marginTop: "0.15rem" }}>
                      <IconeCheck tamanho={13} />
                    </span>
                    <span>{it}</span>
                  </li>
                ))}
              </ul>

              <div className="pacote-divisao">
                50% agora ({dinheiro(p.preco / 2)}) · 50% na entrega ({dinheiro(p.preco / 2)})
              </div>

              <Link className={`botao largo ${p.destaque ? "acento" : ""}`} href={`/montar?pacote=${encodeURIComponent(p.id)}`}>
                escolher {p.nome.toLowerCase()}
              </Link>
            </Surgir>
          ))}
        </div>

        <Surgir className="aviso" atraso={200}>
          <b>Pode somar extras:</b> personagem a mais, cenário, acessórios, alterações depois da
          aprovação. É só escolher o pacote na montagem e marcar os adicionais — a conta mostra
          cada um separado.
        </Surgir>
      </div>
    </section>
  );
}
