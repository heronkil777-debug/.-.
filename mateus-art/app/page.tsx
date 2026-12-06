import Link from "next/link";
import { lerConteudo } from "@/lib/dados";
import { dinheiro } from "@/lib/pedido";
import { IconeDiscord, IconeTikTok, IconeSeta } from "@/lib/vista/Icones";
import { Surgir } from "@/lib/vista/Surgir";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const { perfil, servicos, pacotes, galeria } = await lerConteudo();
  const maisBarato = servicos.length ? Math.min(...servicos.map((s) => s.preco)) : 0;
  const destaques = galeria.slice(0, 6);

  return (
    <>
      {/* ---------------- apresentação ---------------- */}
      <section className="secao">
        <div className="faixa apres">
          <Surgir className="apres-texto">
            <div className="minusculo">comissões abertas</div>
            <h1 className="apres-nome">{perfil.nome || "Mateus"}</h1>
            <p className="apres-titulo">{perfil.titulo}</p>
            <p className="apres-bio">{perfil.bio}</p>
            <p className="apres-estilo">{perfil.estilo}</p>

            <div className="linha" style={{ marginTop: "1.1rem", gap: "0.5rem" }}>
              <Link className="botao acento" href="/montar">
                montar minha comissão <IconeSeta tamanho={16} />
              </Link>
              <Link className="botao claro" href="/portfolio">
                ver portfólio
              </Link>
            </div>

            <div className="linha" style={{ marginTop: "0.9rem", gap: "0.45rem" }}>
              {perfil.discord ? (
                <a className="botao fantasma pequeno" href={perfil.discord} target="_blank" rel="noreferrer">
                  <IconeDiscord tamanho={16} /> {perfil.discordNome || "Discord"}
                </a>
              ) : null}
              {perfil.tiktok ? (
                <a className="botao fantasma pequeno" href={perfil.tiktok} target="_blank" rel="noreferrer">
                  <IconeTikTok tamanho={16} /> {perfil.tiktokNome || "TikTok"}
                </a>
              ) : null}
            </div>
          </Surgir>

          <Surgir className="apres-foto" atraso={120}>
            {perfil.foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={perfil.foto} alt={`Retrato de ${perfil.nome}`} />
            ) : (
              <div className="foto-vazia">
                <span>foto / avatar</span>
                <small>o Mateus troca pelo painel</small>
              </div>
            )}
          </Surgir>
        </div>

        <div className="faixa">
          <Surgir className="tira" atraso={200}>
            <div>
              <span className="tira-num">{servicos.length}</span>
              <span className="tira-rot">serviços no catálogo</span>
            </div>
            <div>
              <span className="tira-num">{pacotes.length}</span>
              <span className="tira-rot">pacotes especiais</span>
            </div>
            <div>
              <span className="tira-num">{maisBarato ? dinheiro(maisBarato) : "—"}</span>
              <span className="tira-rot">a partir de</span>
            </div>
            <div>
              <span className="tira-num">50 / 50</span>
              <span className="tira-rot">entrada e entrega</span>
            </div>
          </Surgir>
        </div>
      </section>

      {/* ---------------- como funciona ---------------- */}
      <section className="secao-fina" style={{ background: "var(--papel-2)", padding: "2.6rem 0" }}>
        <div className="faixa">
          <Surgir>
            <h2 style={{ fontSize: "clamp(1.4rem, 3vw, 1.9rem)", marginBottom: "1.1rem" }}>
              Como funciona
            </h2>
          </Surgir>
          <div className="passos">
            {[
              ["01", "Escolha o que quer", "Um tipo de ilustração, um estilo, um design — ou um pacote pronto que já vem com tudo."],
              ["02", "Veja o valor na hora", "Cada escolha atualiza o total. Se um pacote já cobre algo, não cobro duas vezes."],
              ["03", "Mande a mensagem", "O site gera seu pedido pronto. Copia e me manda no Discord ou no TikTok com as referências."],
            ].map(([n, t, d], i) => (
              <Surgir key={n} className="passo" atraso={i * 90}>
                <span className="passo-num">{n}</span>
                <b>{t}</b>
                <p>{d}</p>
              </Surgir>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- pacotes ---------------- */}
      <section className="secao">
        <div className="faixa">
          <div className="titulo-secao">
            <h2>Pacotes</h2>
            <span className="apoio">Se já sabe o que quer, o pacote sai mais barato que montar peça por peça.</span>
          </div>
          <div className="pacotes">
            {pacotes.map((p, i) => (
              <Surgir key={p.id} className={`pacote ${p.destaque ? "destaque" : ""}`} atraso={i * 80}>
                {p.destaque ? <span className="etiqueta acento">mais pedido</span> : null}
                <h3>{p.nome}</h3>
                <div className="pacote-preco">{dinheiro(p.preco)}</div>
                <p className="fraco" style={{ fontSize: "0.88rem" }}>{p.resumo}</p>
                <ul>
                  {p.itens.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
                <Link className="botao largo" href={`/montar?pacote=${encodeURIComponent(p.id)}`}>
                  escolher este
                </Link>
              </Surgir>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- portfólio em recorte ---------------- */}
      <section className="secao-fina" style={{ paddingBottom: "3rem" }}>
        <div className="faixa">
          <div className="titulo-secao">
            <h2>Trabalhos</h2>
            <Link className="botao fantasma pequeno" href="/portfolio">
              ver tudo <IconeSeta tamanho={15} />
            </Link>
          </div>
          {destaques.length ? (
            <div className="mini-galeria">
              {destaques.map((g, i) => (
                <Surgir key={g.id} className="mini-arte" atraso={i * 70}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.imagem} alt={g.titulo} loading="lazy" />
                </Surgir>
              ))}
            </div>
          ) : (
            <div className="cartao vazio-painel">
              <b>A galeria ainda está vazia</b>
              <p className="fraco" style={{ fontSize: "0.9rem" }}>
                As artes entram pelo painel — cada uma com título, descrição e categoria. Enquanto
                isso, o catálogo e a montagem de pedido já funcionam.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
