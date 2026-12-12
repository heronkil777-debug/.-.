"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { calcularPedido, dinheiro, mensagemDoPedido } from "../pedido";
import type { Categoria, Pacote, Pagamento, Perfil, Servico } from "../conteudo";
import { IconeCheck, IconeCopiar, IconeDiscord, IconeFechar, IconeTikTok } from "./Icones";

/**
 * A montagem da comissão. Tudo acontece no navegador: escolha, conta e
 * mensagem. O servidor só entra para guardar o registro do pedido (opcional).
 *
 * Regra do pacote: se um pacote está escolhido, o que ele inclui aparece como
 * "incluído", não é cobrado de novo e não pode ser somado por fora.
 */
export function Montagem({
  categorias,
  servicos,
  pacotes,
  perfil,
  pagamento,
  iniciais,
  pacoteInicial,
}: {
  categorias: Categoria[];
  servicos: Servico[];
  pacotes: Pacote[];
  perfil: Perfil;
  pagamento: Pagamento;
  iniciais: string[];
  pacoteInicial: string;
}) {
  const [escolhidos, setEscolhidos] = useState<string[]>(iniciais);
  const [pacoteId, setPacoteId] = useState<string>(pacoteInicial);
  const [ver, setVer] = useState<"servicos" | "pacotes">("servicos");
  const [mensagem, setMensagem] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [guardado, setGuardado] = useState<"nao" | "sim" | "falhou">("nao");
  const [recado, setRecado] = useState("");
  const [categoria, setCategoria] = useState<string>(categorias[0]?.id ?? "");
  const [cliente, setCliente] = useState("");

  const pacote = useMemo(() => pacotes.find((p) => p.id === pacoteId) ?? null, [pacotes, pacoteId]);

  const porId = useMemo(() => new Map(servicos.map((s) => [s.id, s])), [servicos]);

  const itensEscolhidos = useMemo(
    () =>
      escolhidos
        .map((id) => porId.get(id))
        .filter((s): s is Servico => Boolean(s))
        .map((s) => ({ nome: s.nome, preco: s.preco })),
    [escolhidos, porId],
  );

  const resumo = useMemo(
    () =>
      calcularPedido(
        pacote ? { nome: pacote.nome, preco: pacote.preco, inclui: pacote.inclui } : null,
        itensEscolhidos,
      ),
    [pacote, itensEscolhidos],
  );

  /* o que o pacote cobre não pode ser somado por fora */
  const chaveOk =
    Boolean(pagamento.chave) && pagamento.chave !== "troque-esta-chave-no-painel";

  const cobertos = useMemo(
    () => new Set((pacote?.inclui ?? []).map((n) => n.trim().toLowerCase())),
    [pacote],
  );

  /* a lista do pedido só ganha sombra e dica quando não cabe inteira */
  const [rolavel, setRolavel] = useState(false);
  const listaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const medir = () => {
      const el = listaRef.current?.querySelector(".resumo-linhas");
      setRolavel(el ? el.scrollHeight > el.clientHeight + 2 : false);
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [resumo, pacote]);

  function alternar(id: string) {
    setEscolhidos((atual) => (atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id]));
  }

  /* refazer a mensagem quando a escolha muda, mas só se o cliente ainda não
     editou à mão (não sobrescrever o que ele escreveu) */
  const [mensagemEditada, setMensagemEditada] = useState(false);
  useEffect(() => {
    if (mensagemEditada) return;
    setMensagem(
      mensagemDoPedido({
        pacote: pacote?.nome ?? null,
        adicionais: resumo.linhas.filter((l) => l.chave !== "pacote").map((l) => l.nome),
        inclusos: resumo.inclusos,
        total: resumo.total,
        cliente,
      }),
    );
  }, [pacote, resumo, mensagemEditada, cliente]);

  async function copiar() {
    const area = document.getElementById("mensagem-pedido") as HTMLTextAreaElement | null;

    // 1ª tentativa: API moderna (precisa de HTTPS ou localhost)
    try {
      await navigator.clipboard.writeText(mensagem);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2200);
      return;
    } catch {
      /* segue para o plano B */
    }

    // 2º plano: selecionar e usar o comando antigo do navegador
    if (area) {
      area.focus();
      area.select();
      area.setSelectionRange(0, mensagem.length);
      let deu = false;
      try {
        deu = document.execCommand("copy");
      } catch {
        deu = false;
      }
      if (deu) {
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2200);
        return;
      }
    }

    // 3º plano: deixa selecionado e diz o que fazer (nunca falha calado)
    setCopiado(false);
    setRecado("Selecionamos o texto: toque em copiar do seu celular (ou Ctrl+C).");
  }

  async function guardar() {
    try {
      const r = await fetch("/api/pedido", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pacote: pacote?.nome ?? null,
          escolhidos: escolhidos.map((id) => porId.get(id)?.nome ?? "").filter(Boolean),
          total: resumo.total,
          mensagem,
        }),
      });
      setGuardado(r.ok ? "sim" : "falhou");
    } catch {
      setGuardado("falhou");
    }
  }

  const daCategoria = servicos.filter((s) => s.categoria === categoria);
  const temEscolha = resumo.linhas.length > 0;

  return (
    <div className="montagem">
      {/* ---------------- coluna de escolha ---------------- */}
      <div className="montagem-escolha">
        <div className="abas" role="tablist" aria-label="Escolher serviços ou pacotes">
          <button
            role="tab"
            aria-selected={ver === "servicos"}
            className={`aba ${ver === "servicos" ? "ativa" : ""}`}
            onClick={() => setVer("servicos")}
          >
            Serviços
          </button>
          <button
            role="tab"
            aria-selected={ver === "pacotes"}
            className={`aba ${ver === "pacotes" ? "ativa" : ""}`}
            onClick={() => setVer("pacotes")}
          >
            Pacotes
          </button>
        </div>

        {ver === "servicos" ? (
          <>
            <div className="abas" role="tablist" aria-label="Categoria">
              {categorias.map((c) => (
                <button
                  key={c.id}
                  role="tab"
                  aria-selected={categoria === c.id}
                  className={`aba ${categoria === c.id ? "ativa" : ""}`}
                  onClick={() => setCategoria(c.id)}
                >
                  {c.nome}
                </button>
              ))}
            </div>

            <div className="lista-escolha">
              {daCategoria.map((s) => {
                const marcado = escolhidos.includes(s.id);
                const coberto = cobertos.has(s.nome.trim().toLowerCase());
                return (
                  <button
                    key={s.id}
                    className={`linha-escolha ${marcado ? "marcada" : ""} ${coberto ? "coberta" : ""}`}
                    onClick={() => alternar(s.id)}
                    aria-pressed={marcado}
                  >
                    <span className="caixa">{marcado ? <IconeCheck tamanho={13} /> : null}</span>
                    <span className="linha-escolha-texto">
                      <b>{s.nome}</b>
                      <small>{s.descricao}</small>
                      {coberto ? (
                        <small className="aviso-coberto">
                          já incluído no {pacote?.nome} — não cobro de novo
                        </small>
                      ) : null}
                    </span>
                    <span className="linha-escolha-preco">{dinheiro(s.preco)}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="lista-escolha">
            <button
              className={`linha-escolha ${pacoteId === "" ? "marcada" : ""}`}
              onClick={() => setPacoteId("")}
              aria-pressed={pacoteId === ""}
            >
              <span className="caixa">{pacoteId === "" ? <IconeCheck tamanho={13} /> : null}</span>
              <span className="linha-escolha-texto">
                <b>Sem pacote</b>
                <small>montar peça por peça, do jeito que você escolher</small>
              </span>
              <span className="linha-escolha-preco">{dinheiro(0)}</span>
            </button>

            {pacotes.map((p) => {
              const marcado = pacoteId === p.id;
              return (
                <button
                  key={p.id}
                  className={`linha-escolha ${marcado ? "marcada" : ""}`}
                  onClick={() => setPacoteId(p.id)}
                  aria-pressed={marcado}
                >
                  <span className="caixa">{marcado ? <IconeCheck tamanho={13} /> : null}</span>
                  <span className="linha-escolha-texto">
                    <b>
                      {p.nome} {p.destaque ? <span className="etiqueta acento">mais pedido</span> : null}
                    </b>
                    <small>{p.resumo}</small>
                    <small className="fraco">{p.itens.join(" · ")}</small>
                  </span>
                  <span className="linha-escolha-preco">{dinheiro(p.preco)}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* ---------------- mensagem gerada ---------------- */}
        {mensagem ? (
          <div className="mensagem-area cartao" id="pedido">
            <div className="linha entre" style={{ marginBottom: "0.5rem" }}>
              <div>
                <div className="minusculo">mensagem pronta</div>
                <p className="fraco" style={{ fontSize: "0.82rem" }}>
                  Pode editar antes de enviar. Depois copia e manda no Discord ou no TikTok.
                </p>
              </div>
            </div>

            <textarea
              id="mensagem-pedido"
              value={mensagem}
              rows={11}
              aria-label="mensagem do pedido"
              onChange={(e) => {
                setMensagem(e.target.value);
                setMensagemEditada(true);
              }}
            />

            {recado ? (
              <div className="aviso" style={{ marginTop: "0.5rem", fontSize: "0.82rem" }}>{recado}</div>
            ) : null}

            <div className="linha" style={{ gap: "0.5rem", marginTop: "0.6rem" }}>
              <button className={`botao ${copiado ? "claro" : ""}`} onClick={copiar}>
                {copiado ? (
                  <>
                    <IconeCheck tamanho={15} /> copiado
                  </>
                ) : (
                  <>
                    <IconeCopiar tamanho={15} /> copiar mensagem
                  </>
                )}
              </button>

              {perfil.discord ? (
                <a className="botao claro" href={perfil.discord} target="_blank" rel="noreferrer">
                  <IconeDiscord tamanho={15} /> enviar pelo Discord
                </a>
              ) : null}
              {perfil.tiktok ? (
                <a className="botao claro" href={perfil.tiktok} target="_blank" rel="noreferrer">
                  <IconeTikTok tamanho={15} /> enviar pelo TikTok
                </a>
              ) : null}
            </div>

            <p className="fraco" style={{ fontSize: "0.78rem", marginTop: "0.5rem" }}>
              {guardado === "sim"
                ? "Pedido registrado aqui — mas o combinado é na conversa: mande a mensagem no Discord."
                : guardado === "falhou"
                  ? "Não consegui registrar o pedido no site, mas a mensagem está pronta: copie e mande."
                  : "O Discord e o TikTok não deixam o site escrever a mensagem sozinho: a mensagem fica aqui, você cola no chat."}
            </p>
          </div>
        ) : null}
      </div>

      {/* ---------------- coluna do resumo ---------------- */}
      <aside className="montagem-resumo">
        <div className="cartao resumo-cartao">
          <div className="resumo-cabeca">
            <div>
              <div className="minusculo">
                seu pedido
                {resumo.linhas.length > 0
                  ? ` · ${resumo.linhas.length} ${resumo.linhas.length === 1 ? "item" : "itens"}`
                  : ""}
              </div>
              <h2 style={{ fontSize: "1.25rem" }}>
                {temEscolha ? "Pronto para enviar" : "Escolha ao lado"}
              </h2>
            </div>
            {temEscolha ? (
              <button
                className="botao fantasma pequeno"
                onClick={() => {
                  setEscolhidos([]);
                  setPacoteId("");
                  setMensagemEditada(false);
                  setMensagem("");
                  setGuardado("nao");
                }}
                title="limpar tudo"
              >
                <IconeFechar tamanho={14} /> limpar
              </button>
            ) : null}
          </div>

          <div className={`resumo-lista ${rolavel ? "rolavel" : ""}`} ref={listaRef}>
          <ul className="resumo-linhas">
            {resumo.linhas.map((l, i) => (
              <li key={`${l.chave}-${i}`} className="surge">
                <span>
                  {l.nome}
                  {l.nota ? <span className="etiqueta" style={{ marginLeft: "0.4rem" }}>{l.nota}</span> : null}
                </span>
                <b>{dinheiro(l.preco)}</b>
              </li>
            ))}
            {resumo.inclusos.map((n) => (
              <li key={`in-${n}`} className="incluida">
                <span>
                  {n} <small>incluído no pacote</small>
                </span>
                <b>{dinheiro(0)}</b>
              </li>
            ))}
            {!temEscolha ? (
              <li className="vazio-resumo">
                <span>Nada escolhido ainda. Cada item aparece aqui com o valor.</span>
              </li>
            ) : null}
          </ul>
          </div>
          {rolavel ? <span className="resumo-dica">role a lista para ver o resto</span> : null}

          <div className="resumo-total">
            <div className="entre">
              <span>Total</span>
              <strong key={resumo.total} className="total-valor surge">
                {dinheiro(resumo.total)}
              </strong>
            </div>
            <div className="entre fraco" style={{ fontSize: "0.85rem" }}>
              <span>50% para começar</span>
              <span>{dinheiro(resumo.entrada)}</span>
            </div>
            <div className="entre fraco" style={{ fontSize: "0.85rem" }}>
              <span>50% na entrega</span>
              <span>{dinheiro(resumo.restante)}</span>
            </div>
          </div>

          {/* loja: o cliente escolhe o quanto paga e vai direto ao Pix com o valor pronto.
             a mensagem do pedido fica como segundo caminho, para quem quer conversar antes. */}
          {chaveOk ? (
            <div className="pix-resumo">
              {/* sem nome do cliente o Pix chega anônimo no extrato (só o banco
                  mostra o nome do pagador). Pedir aqui é o único momento em que
                  a pessoa ainda está com o pedido aberto. */}
              <label className="pix-nome">
                <span>seu nome (pra eu saber de quem é o Pix)</span>
                <input
                  type="text"
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  placeholder="ex: Ana Souza"
                  maxLength={40}
                  autoComplete="name"
                />
              </label>
              <a
                className="botao acento largo"
                href={`/pagamento?s=${escolhidos.join(",")}${pacoteId ? `&p=${pacoteId}` : ""}&v=entrada${cliente.trim() ? `&n=${encodeURIComponent(cliente.trim())}` : ""}`}
                aria-disabled={!temEscolha}
                style={temEscolha ? undefined : { opacity: 0.55, pointerEvents: "none" }}
              >
                pagar {dinheiro(resumo.entrada)} de entrada
              </a>
              <a
                className="botao claro pequeno largo"
                href={`/pagamento?s=${escolhidos.join(",")}${pacoteId ? `&p=${pacoteId}` : ""}&v=inteiro${cliente.trim() ? `&n=${encodeURIComponent(cliente.trim())}` : ""}`}
                aria-disabled={!temEscolha}
                style={temEscolha ? undefined : { opacity: 0.55, pointerEvents: "none" }}
              >
                ou pagar o total {dinheiro(resumo.total)}
              </a>
              <span className="fraco" style={{ fontSize: "0.72rem", textAlign: "center" }}>
                {cliente.trim()
                  ? `o QR já sai com esse valor e com o nome ${cliente.trim().split(" ")[0]} — ${dinheiro(resumo.restante)} só na entrega`
                  : `o QR já sai com esse valor — ${dinheiro(resumo.restante)} só na entrega`}
              </span>

              <details style={{ marginTop: "0.15rem" }}>
                <summary style={{ fontSize: "0.78rem", color: "var(--tinta-suave)", cursor: "pointer" }}>
                  prefiro falar antes de pagar
                </summary>
                <div style={{ display: "grid", gap: "0.45rem", marginTop: "0.5rem" }}>
                  <button
                    className="botao fantasma pequeno largo"
                    disabled={!temEscolha}
                    onClick={guardar}
                  >
                    {guardado === "nao" ? "gerar mensagem do pedido" : "mensagem gerada"}
                  </button>
                  <span style={{ fontSize: "0.75rem" }}>
                    manda no <b>Discord</b> e a gente acerta prazo e referências — o pagamento fica
                    para depois da conversa.
                  </span>
                </div>
              </details>
            </div>
          ) : (
            <div className="pix-resumo">
              <button className="botao acento largo" disabled={!temEscolha} onClick={guardar}>
                {guardado === "nao" ? "gerar pedido e mensagem" : "pedido gerado"}
              </button>
              <p style={{ fontSize: "0.8rem", margin: 0 }}>
                <b>Como paga:</b> {dinheiro(resumo.entrada)} agora e {dinheiro(resumo.restante)} na
                entrega — o Mateus manda a chave do Pix na conversa.
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
