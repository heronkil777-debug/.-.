"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { banco, type Item, type Promo } from "@/lib/banco";
import { casa, precoBRL, soDigitos } from "@/lib/loja";

type Linha = { item: Item; qtd: number };

const GRUPOS: { chave: string; titulo: string; nota: string }[] = [
  { chave: "lanche", titulo: "Lanches", nota: "Todos na chapa, pão brioche, feitos na hora." },
  { chave: "porcao", titulo: "Porções", nota: "Pra dividir — ou não." },
  { chave: "bebida", titulo: "Bebidas", nota: "Tudo gelado." },
];

export default function Cardapio({ itens, promo }: { itens: Item[]; promo: Promo | null }) {
  const [carrinho, setCarrinho] = useState<Record<string, number>>({});
  const [aberto, setAberto] = useState(false);
  const [barraVisivel, setBarraVisivel] = useState(false);

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [tipo, setTipo] = useState<"retirada" | "entrega">("retirada");
  const [endereco, setEndereco] = useState("");
  const [obs, setObs] = useState("");

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [semBanco, setSemBanco] = useState(false);
  const [feito, setFeito] = useState<{
    codigo: string;
    selos_antes: number;
    selos_depois: number;
    brinde: boolean;
    selos_para_brinde: number;
    texto: string;
  } | null>(null);

  const ativos = useMemo(() => itens.filter((i) => i.ativo), [itens]);
  const destaques = ativos.filter((i) => i.destaque);
  const acompanhamentos = ativos.filter((i) => i.categoria !== "lanche");

  const linhas: Linha[] = useMemo(
    () =>
      Object.entries(carrinho)
        .map(([id, qtd]) => {
          const item = ativos.find((i) => i.id === id);
          return item ? { item, qtd } : null;
        })
        .filter((l): l is Linha => Boolean(l)),
    [carrinho, ativos]
  );

  const subtotal = linhas.reduce((s, l) => s + l.item.preco * l.qtd, 0);
  const qtdTotal = linhas.reduce((s, l) => s + l.qtd, 0);
  const taxa = tipo === "entrega" && subtotal > 0 && subtotal < 6000 ? casa.entrega.taxa : 0;
  const total = subtotal + taxa;
  const lanches = linhas.filter((l) => l.item.categoria === "lanche").reduce((s, l) => s + l.qtd, 0);

  useEffect(() => {
    const guardado = window.localStorage.getItem("du:carrinho");
    if (guardado) {
      try {
        setCarrinho(JSON.parse(guardado));
      } catch {}
    }
    const tel = window.localStorage.getItem("du:telefone");
    const nm = window.localStorage.getItem("du:nome");
    if (tel) setTelefone(tel);
    if (nm) setNome(nm);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("du:carrinho", JSON.stringify(carrinho));
  }, [carrinho]);

  useEffect(() => {
    const aoRolar = () => setBarraVisivel(window.scrollY > 420);
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  useEffect(() => {
    document.body.style.overflow = aberto ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [aberto]);

  function mudar(id: string, delta: number) {
    setCarrinho((c) => {
      const q = Math.max(0, (c[id] ?? 0) + delta);
      const novo = { ...c };
      if (q === 0) delete novo[id];
      else novo[id] = q;
      return novo;
    });
  }

  function abrirCarrinho() {
    setErro("");
    setAberto(true);
  }

  async function enviar() {
    setErro("");
    if (qtdTotal === 0) {
      setErro("Escolha pelo menos um item do cardápio.");
      return;
    }
    if (nome.trim().length < 2) {
      setErro("Me diz seu nome pra eu chamar no balcão.");
      return;
    }
    if (soDigitos(telefone).length < 10) {
      setErro("Preciso do WhatsApp com DDD pra te avisar e somar os selos.");
      return;
    }
    if (tipo === "entrega" && endereco.trim().length < 8) {
      setErro("Pra entrega, me passa a rua e o número.");
      return;
    }

    setEnviando(true);
    const idLocal = `DU${Date.now().toString().slice(-6)}`;
    // O texto do WhatsApp é montado aqui, com o carrinho ainda cheio.
    // Depois que o carrinho é limpo, isto continua valendo.
    const corpo = (codigo: string) =>
      [
        `*Pedido ${codigo} — ${casa.nome}*`,
        "",
        ...linhas.map((x) => `${x.qtd}x ${x.item.nome} — ${precoBRL(x.item.preco * x.qtd)}`),
        "",
        tipo === "entrega" ? `*Entrega* em ${endereco.trim()}` : "*Retirada no balcão*",
        taxa ? `Taxa de entrega: ${precoBRL(taxa)}` : "",
        `*Total: ${precoBRL(total)}*`,
        obs.trim() ? `Obs: ${obs.trim()}` : "",
        "",
        `${nome.trim()} — ${telefone}`,
      ]
        .filter(Boolean)
        .join("\n");
    try {
      const r = await banco.criarPedido({
        nome: nome.trim(),
        telefone,
        tipo,
        endereco: tipo === "entrega" ? endereco.trim() : null,
        obs: obs.trim() || null,
        itens: linhas.map((l) => ({
          id: l.item.id,
          nome: l.item.nome,
          qtd: l.qtd,
          preco: l.item.preco,
          categoria: l.item.categoria,
        })),
        total,
      });
      window.localStorage.setItem("du:telefone", telefone);
      window.localStorage.setItem("du:nome", nome.trim());
      setFeito({ ...r, texto: corpo(r.codigo) });
      setCarrinho({});
    } catch {
      // O banco pode cair, o cliente não pode ficar sem pedir. Anota aqui e
      // entrega a mensagem pronta pro WhatsApp — o Du recebe do mesmo jeito.
      window.localStorage.setItem("du:telefone", telefone);
      window.localStorage.setItem("du:nome", nome.trim());
      try {
        const fila = JSON.parse(window.localStorage.getItem("du:fila") || "[]");
        fila.push({ idLocal, nome, telefone, tipo, endereco, obs, linhas, total, quando: new Date().toISOString() });
        window.localStorage.setItem("du:fila", JSON.stringify(fila.slice(-40)));
      } catch {}
      setFeito({
        codigo: `${idLocal}*`,
        selos_antes: 0,
        selos_depois: lanches,
        brinde: false,
        selos_para_brinde: Math.max(0, casa.fidelidade.meta - lanches),
        texto: corpo(idLocal),
      });
      setSemBanco(true);
      setCarrinho({});
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      {/* -------------------------------------------------- destaques */}
      {destaques.length > 0 && (
        <div className="destaques" aria-label="Os mais pedidos">
          {destaques.slice(0, 3).map((d) => (
            <a key={d.id} className="destaque" href={`#item-${d.id}`}>
              {d.foto ? (
                <Image
                  src={d.foto}
                  alt={d.nome}
                  width={640}
                  height={480}
                  sizes="(min-width: 720px) 33vw, 78vw"
                />
              ) : null}
              <div className="destaque-texto">
                <h3>{d.nome}</h3>
                <span>{precoBRL(d.preco)}</span>
              </div>
            </a>
          ))}
        </div>
      )}

      {/* -------------------------------------------------- listas */}
      {GRUPOS.map((g) => {
        const lista = ativos.filter((i) => i.categoria === g.chave);
        if (!lista.length) return null;
        return (
          <section key={g.chave} id={g.chave} style={{ marginBottom: "1.8rem" }}>
            <div className="secao-cabeca" style={{ marginBottom: "0.8rem" }}>
              <div>
                <span className="olho">{g.titulo}</span>
                <h2 style={{ fontSize: "clamp(1.4rem,4vw,1.9rem)" }}>{g.titulo}</h2>
              </div>
              <p>{g.nota}</p>
            </div>
            <div className="grade-itens">
              {lista.map((i) => (
                <article className="item" id={`item-${i.id}`} key={i.id}>
                  <div className="item-foto">
                    {i.foto ? (
                      <Image
                        src={i.foto}
                        alt={i.nome}
                        width={220}
                        height={220}
                        sizes="100px"
                        loading="lazy"
                      />
                    ) : (
                      <span>foto<br />em breve</span>
                    )}
                  </div>
                  <div className="item-corpo">
                    <h3>{i.nome}</h3>
                    <p>{i.descricao}</p>
                    <div className="item-pe">
                      <span className="item-preco">{precoBRL(i.preco)}</span>
                      <button
                        type="button"
                        className="item-add"
                        data-no-carrinho={carrinho[i.id] ? "sim" : "nao"}
                        onClick={() => {
                          mudar(i.id, 1);
                          setBarraVisivel(true);
                        }}
                        aria-label={`Adicionar ${i.nome} ao pedido`}
                      >
                        {carrinho[i.id] ? `+ mais (${carrinho[i.id]})` : "+ adicionar"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      })}

      {/* -------------------------------------------------- acompanhamentos rápidos */}
      {acompanhamentos.length > 0 && (
        <div style={{ marginTop: "0.6rem" }}>
          <span className="olho">Fecha o pedido</span>
          <div className="combos" style={{ marginTop: "0.6rem" }}>
            {acompanhamentos.slice(0, 4).map((a) => (
              <button
                type="button"
                key={a.id}
                className="combo"
                data-on={carrinho[a.id] ? "sim" : "nao"}
                onClick={() => mudar(a.id, 1)}
                style={{ textAlign: "left", width: "100%" }}
              >
                <span className="combo-caixa" aria-hidden="true" />
                <span className="combo-texto">
                  <strong>{a.nome}</strong>
                  <small>{a.descricao}</small>
                </span>
                <span className="combo-preco">{precoBRL(a.preco)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* -------------------------------------------------- barra do celular */}
      <div className="barra" data-visivel={barraVisivel ? "sim" : "nao"}>
        <div className="barra-total">
          <small>{qtdTotal === 0 ? "seu pedido" : `${qtdTotal} ${qtdTotal === 1 ? "item" : "itens"}`}</small>
          <strong>{precoBRL(total)}</strong>
        </div>
        <button
          type="button"
          className="botao botao-brasa"
          onClick={() => (qtdTotal === 0 ? document.getElementById("cardapio")?.scrollIntoView({ behavior: "smooth" }) : abrirCarrinho())}
        >
          {qtdTotal === 0 ? "ver cardápio" : "fechar pedido"}
        </button>
      </div>

      {/* -------------------------------------------------- carrinho */}
      {aberto && (
        <div className="cortina" role="dialog" aria-modal="true" aria-label="Seu pedido" onClick={() => !enviando && setAberto(false)}>
          <div className="carrinho" onClick={(e) => e.stopPropagation()}>
            <div className="carrinho-topo">
              <h2>{feito ? "Pedido anotado" : "Seu pedido"}</h2>
              <button type="button" className="fechar" onClick={() => setAberto(false)} aria-label="Fechar">
                ✕
              </button>
            </div>

            {feito ? (
              <div className="confirmado">
                <p style={{ color: "var(--creme-suave)" }}>
                  Manda a mensagem no WhatsApp que eu já começo a chapa.
                </p>
                {semBanco && (
                  <p className="aviso aviso-erro" style={{ textAlign: "left" }}>
                    O sistema de selos está fora do ar agora, então os selos deste pedido não foram
                    somados na cartela. O pedido chega normal no WhatsApp.
                  </p>
                )}
                <span className="codigo">{feito.codigo}</span>

                {!semBanco && feito.brinde ? (
                  <div className="aviso aviso-brinde">
                    <strong>Fechou os 10 selos: {casa.fidelidade.premio}.</strong>
                    <br />
                    Avise no WhatsApp que esse pedido tem o brinde.
                  </div>
                ) : semBanco ? null : (
                  <div className="aviso aviso-bom">
                    Você ficou com <strong>{feito.selos_depois} selos</strong>.
                    {feito.selos_para_brinde > 0
                      ? ` Faltam ${feito.selos_para_brinde} pro ${casa.fidelidade.premio}.`
                      : ""}
                  </div>
                )}

                <a
                  className="botao botao-brasa"
                  style={{ width: "100%", marginTop: "0.4rem" }}
                  href={`https://wa.me/${casa.zap}?text=${encodeURIComponent(feito.texto)}`}
                  target="_blank"
                  rel="noopener"
                >
                  mandar no whatsapp
                </a>
                <button
                  type="button"
                  className="botao botao-vazio"
                  style={{ width: "100%", marginTop: "0.5rem" }}
                  onClick={() => {
                    setFeito(null);
                    setAberto(false);
                  }}
                >
                  ver o cardápio de novo
                </button>
                <p className="micro">
                  O pedido só é confirmado quando eu responder no WhatsApp. Mas já está anotado aí.
                </p>
              </div>
            ) : (
              <>
                {qtdTotal === 0 ? (
                  <p className="vazio">Seu pedido está vazio. Escolhe um lanche aí embaixo.</p>
                ) : (
                  <>
                    {linhas.map((l) => (
                      <div className="linha-pedido" key={l.item.id}>
                        <div className="linha-pedido-nome">
                          {l.item.nome}
                          <small>{precoBRL(l.item.preco)} cada</small>
                        </div>
                        <div className="qtd">
                          <button type="button" onClick={() => mudar(l.item.id, -1)} aria-label="Tirar um">
                            −
                          </button>
                          <span>{l.qtd}</span>
                          <button type="button" onClick={() => mudar(l.item.id, 1)} aria-label="Pôr mais um">
                            +
                          </button>
                        </div>
                        <strong style={{ fontFamily: "var(--fonte-estreita)", minWidth: "4.4rem", textAlign: "right" }}>
                          {precoBRL(l.item.preco * l.qtd)}
                        </strong>
                      </div>
                    ))}

                    <div className="carrinho-total">
                      <span>Total {taxa ? "(com entrega)" : ""}</span>
                      <strong>{precoBRL(total)}</strong>
                    </div>
                    {tipo === "entrega" && taxa === 0 && subtotal > 0 && (
                      <p className="micro" style={{ marginBottom: "0.6rem" }}>
                        Entrega grátis acima de R$ 60.
                      </p>
                    )}

                    <div className="escolha">
                      <button type="button" aria-pressed={tipo === "retirada"} onClick={() => setTipo("retirada")}>
                        retirar no balcão
                      </button>
                      <button type="button" aria-pressed={tipo === "entrega"} onClick={() => setTipo("entrega")}>
                        entregar em casa
                      </button>
                    </div>

                    {tipo === "entrega" && (
                      <div className="campo">
                        <label htmlFor="end">rua e número</label>
                        <input
                          id="end"
                          value={endereco}
                          onChange={(e) => setEndereco(e.target.value)}
                          placeholder="Rua das Acácias, 250 — ap 12"
                          autoComplete="street-address"
                        />
                      </div>
                    )}

                    <div className="duas-colunas">
                      <div className="campo">
                        <label htmlFor="nome">seu nome</label>
                        <input
                          id="nome"
                          value={nome}
                          onChange={(e) => setNome(e.target.value)}
                          placeholder="Du"
                          autoComplete="given-name"
                        />
                      </div>
                      <div className="campo">
                        <label htmlFor="tel">whatsapp</label>
                        <input
                          id="tel"
                          value={telefone}
                          onChange={(e) => setTelefone(e.target.value)}
                          placeholder="(18) 99999-0000"
                          inputMode="tel"
                          autoComplete="tel"
                        />
                      </div>
                    </div>

                    <div className="campo">
                      <label htmlFor="obs">alguma coisa? (sem cebola, ponto da carne…)</label>
                      <textarea id="obs" value={obs} onChange={(e) => setObs(e.target.value)} />
                    </div>

                    {erro && <p className="aviso aviso-erro">{erro}</p>}

                    <button
                      type="button"
                      className="botao botao-brasa"
                      style={{ width: "100%" }}
                      onClick={enviar}
                      disabled={enviando}
                    >
                      {enviando ? "anotando…" : `fazer pedido — ${precoBRL(total)}`}
                    </button>
                    <p className="micro">
                      {lanches > 0
                        ? `${lanches} ${lanches === 1 ? "lanche" : "lanches"} = ${lanches} ${lanches === 1 ? "selo" : "selos"} de fidelidade.`
                        : "Lanche conta selo de fidelidade."}
                      {" "}Sem cadastro, sem senha.
                    </p>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
