"use client";

import { useCallback, useEffect, useState } from "react";
import { banco, type Pedido, type Promo } from "@/lib/banco";
import { nomesDia, precoBRL, telefoneBonito } from "@/lib/loja";

const ABAS = ["pedidos", "promoção", "fidelidade", "ajustes"] as const;
type Aba = (typeof ABAS)[number];

const STATUS: Record<Pedido["status"], string> = {
  novo: "novo",
  preparo: "na chapa",
  saiu: "saiu pra entrega",
  entregue: "entregue",
  cancelado: "cancelado",
};

const PROXIMO: Record<Pedido["status"], Pedido["status"] | null> = {
  novo: "preparo",
  preparo: "saiu",
  saiu: "entregue",
  entregue: null,
  cancelado: null,
};

export default function Painel() {
  const [pin, setPin] = useState("");
  const [entrou, setEntrou] = useState(false);
  const [erro, setErro] = useState("");
  const [aba, setAba] = useState<Aba>("pedidos");

  const [resumo, setResumo] = useState<{
    pedidos_hoje: number;
    faturamento_hoje: number;
    novos: number;
    clientes_fidelidade: number;
    brindes_dados: number;
  } | null>(null);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [clientes, setClientes] = useState<
    { telefone: string; nome: string; selos: number; resgatados: number }[]
  >([]);

  const [carregando, setCarregando] = useState(false);
  const [aviso, setAviso] = useState("");

  const [diaEdit, setDiaEdit] = useState(new Date().getDay());
  const [form, setForm] = useState({ titulo: "", descricao: "", preco_de: "", preco_por: "", ativo: true });

  const [pinNovo, setPinNovo] = useState("");

  const [seloTel, setSeloTel] = useState("");
  const [seloNome, setSeloNome] = useState("");
  const [seloQtd, setSeloQtd] = useState("1");
  const [seloMsg, setSeloMsg] = useState("");

  const carregar = useCallback(
    async (p: string) => {
      setCarregando(true);
      setAviso("");
      try {
        const [r, pd, pr, cl] = await Promise.all([
          banco.resumoPainel(p),
          banco.pedidos(p),
          banco.promos(),
          banco.fidelidade(p),
        ]);
        setResumo(r);
        setPedidos(pd);
        setPromos(pr);
        setClientes(cl);
        setEntrou(true);
        window.localStorage.setItem("du:pin", p);
      } catch (e) {
        setEntrou(false);
        setErro(e instanceof Error ? e.message : "PIN não confere.");
        window.localStorage.removeItem("du:pin");
      } finally {
        setCarregando(false);
      }
    },
    []
  );

  useEffect(() => {
    const salvo = window.localStorage.getItem("du:pin");
    if (salvo) {
      setPin(salvo);
      carregar(salvo);
    }
  }, [carregar]);

  useEffect(() => {
    const p = promos.find((x) => x.dia === diaEdit);
    setForm({
      titulo: p?.titulo ?? "",
      descricao: p?.descricao ?? "",
      preco_de: p?.preco_de ? String(p.preco_de / 100) : "",
      preco_por: p?.preco_por ? String(p.preco_por / 100) : "",
      ativo: p?.ativo ?? true,
    });
  }, [diaEdit, promos]);

  async function salvarPromo() {
    setAviso("");
    try {
      await banco.salvarPromo(pin, {
        dia: diaEdit,
        titulo: form.titulo.trim(),
        descricao: form.descricao.trim(),
        preco_de: form.preco_de ? Math.round(Number(form.preco_de.replace(",", ".")) * 100) : null,
        preco_por: form.preco_por ? Math.round(Number(form.preco_por.replace(",", ".")) * 100) : null,
        ativo: form.ativo,
      });
      setPromos(await banco.promos());
      setAviso("Salvo. O site já está mostrando isso.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu pra salvar.");
    }
  }

  async function avancar(p: Pedido) {
    const prox = PROXIMO[p.status];
    if (!prox) return;
    try {
      await banco.trocarStatus(pin, p.id, prox);
      setPedidos(await banco.pedidos(pin));
      setResumo(await banco.resumoPainel(pin));
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu pra mudar o status.");
    }
  }

  async function cancelar(p: Pedido) {
    if (!window.confirm(`Cancelar o pedido ${p.codigo}?`)) return;
    await banco.trocarStatus(pin, p.id, "cancelado");
    setPedidos(await banco.pedidos(pin));
    setResumo(await banco.resumoPainel(pin));
  }

  if (!entrou) {
    return (
      <main className="painel">
        <div className="painel-entrada">
          <span className="marca-brasa" aria-hidden="true" />
          <h1>Painel do Du</h1>
          <p>Aqui você troca a promoção do dia, vê os pedidos e os clientes da fidelidade.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              carregar(pin);
            }}
          >
            <div className="campo">
              <label htmlFor="pin">senha do painel</label>
              <input
                id="pin"
                type="password"
                inputMode="numeric"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                autoFocus
              />
            </div>
            {erro && <p className="aviso aviso-erro">{erro}</p>}
            <button className="botao botao-brasa" style={{ width: "100%" }} disabled={carregando}>
              {carregando ? "entrando…" : "entrar"}
            </button>
          </form>
          <p className="micro">
            Senha inicial: <strong>dudu2026</strong> — troque em Ajustes no primeiro acesso.
          </p>
          <a className="micro" href="/" style={{ display: "block", color: "var(--creme-fraco)" }}>
            ← voltar pro site
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="painel">
      <header className="painel-topo">
        <div>
          <span className="olho">painel do Du</span>
          <h1>Hoje</h1>
        </div>
        <button
          className="botao botao-vazio"
          onClick={() => {
            window.localStorage.removeItem("du:pin");
            setEntrou(false);
            setPin("");
          }}
        >
          sair
        </button>
      </header>

      <div className="painel-numeros">
        <div>
          <strong>{resumo?.pedidos_hoje ?? 0}</strong>
          <span>pedidos hoje</span>
        </div>
        <div>
          <strong>{precoBRL(resumo?.faturamento_hoje ?? 0)}</strong>
          <span>faturamento hoje</span>
        </div>
        <div>
          <strong>{resumo?.novos ?? 0}</strong>
          <span>pedidos novos</span>
        </div>
        <div>
          <strong>{resumo?.brindes_dados ?? 0}</strong>
          <span>brindes dados</span>
        </div>
      </div>

      <nav className="abas" aria-label="Seções do painel">
        {ABAS.map((a) => (
          <button key={a} className="aba" aria-pressed={aba === a} onClick={() => setAba(a)}>
            {a}
          </button>
        ))}
      </nav>

      {aviso && <p className="aviso aviso-bom">{aviso}</p>}

      {aba === "pedidos" && (
        <section>
          <div className="painel-sub">
            <h2>Pedidos de hoje e de antes</h2>
            <button className="botao botao-vazio" onClick={() => carregar(pin)}>
              atualizar
            </button>
          </div>
          {pedidos.length === 0 && <p className="vazio">Nenhum pedido ainda. Quando chegar, aparece aqui.</p>}
          <div className="lista-pedidos">
            {pedidos.map((p) => (
              <article className="cartao-pedido" key={p.id} data-status={p.status}>
                <div className="cartao-pedido-topo">
                  <div>
                    <strong>{p.codigo}</strong>
                    <span className="etiqueta">{STATUS[p.status]}</span>
                  </div>
                  <strong>{precoBRL(p.total)}</strong>
                </div>
                <p className="cartao-pedido-cliente">
                  {p.nome} · {telefoneBonito(p.telefone)} ·{" "}
                  {p.tipo === "entrega" ? `entrega: ${p.endereco}` : "retira no balcão"}
                </p>
                <ul className="cartao-pedido-itens">
                  {p.itens.map((i, k) => (
                    <li key={k}>
                      {i.qtd}x {i.nome} — {precoBRL(i.preco * i.qtd)}
                    </li>
                  ))}
                </ul>
                {p.obs && <p className="cartao-pedido-obs">obs: {p.obs}</p>}
                {p.brinde && <p className="cartao-pedido-brinde">🎁 este pedido tem brinde de fidelidade</p>}
                <div className="cartao-pedido-acoes">
                  <a
                    className="botao botao-vazio"
                    href={`https://wa.me/55${p.telefone}?text=${encodeURIComponent(
                      `Oi, ${p.nome.split(" ")[0]}! Recebi seu pedido ${p.codigo} no Hambúrguer do Du.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    chamar no zap
                  </a>
                  {PROXIMO[p.status] && (
                    <button className="botao botao-brasa" onClick={() => avancar(p)}>
                      marcar {STATUS[PROXIMO[p.status]!]}
                    </button>
                  )}
                  {p.status !== "cancelado" && p.status !== "entregue" && (
                    <button className="botao botao-vazio" onClick={() => cancelar(p)}>
                      cancelar
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {aba === "promoção" && (
        <section>
          <h2>Promoção do dia</h2>
          <p className="painel-dica">
            Um cartão pra cada dia da semana. O site mostra sozinho a promoção do dia de hoje — você
            não precisa lembrar de trocar.
          </p>

          <div className="abas" style={{ marginBottom: "1rem" }}>
            {nomesDia.map((n, i) => (
              <button
                key={n}
                className="aba"
                aria-pressed={diaEdit === i}
                onClick={() => setDiaEdit(i)}
              >
                {n}
                {promos.find((p) => p.dia === i)?.ativo ? " •" : ""}
              </button>
            ))}
          </div>

          <div className="painel-form">
            <div className="campo">
              <label htmlFor="titulo">título da promoção</label>
              <input
                id="titulo"
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                placeholder="Quarta em dobro"
              />
            </div>
            <div className="campo">
              <label htmlFor="desc">o que vem na promoção</label>
              <textarea
                id="desc"
                value={form.descricao}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                placeholder="Du Duplo pela metade do preço. Só hoje, só no site."
              />
            </div>
            <div className="duas-colunas">
              <div className="campo">
                <label htmlFor="de">preço cheio (R$)</label>
                <input
                  id="de"
                  value={form.preco_de}
                  onChange={(e) => setForm({ ...form, preco_de: e.target.value })}
                  placeholder="36,00"
                  inputMode="decimal"
                />
              </div>
              <div className="campo">
                <label htmlFor="por">preço da promo (R$)</label>
                <input
                  id="por"
                  value={form.preco_por}
                  onChange={(e) => setForm({ ...form, preco_por: e.target.value })}
                  placeholder="18,00"
                  inputMode="decimal"
                />
              </div>
            </div>
            <button
              className="combo"
              data-on={form.ativo ? "sim" : "nao"}
              onClick={() => setForm({ ...form, ativo: !form.ativo })}
              style={{ width: "100%" }}
            >
              <span className="combo-caixa" aria-hidden="true" />
              <span className="combo-texto">
                <strong>Promoção ativa</strong>
                <small>desmarque pra esconder sem apagar o texto</small>
              </span>
            </button>

            <button
              className="botao botao-brasa"
              style={{ width: "100%", marginTop: "0.8rem" }}
              onClick={salvarPromo}
            >
              salvar {nomesDia[diaEdit]}
            </button>
            <p className="micro">
              O site atualiza em até 1 minuto. Se quiser ver na hora, abre o site no celular e puxa
              pra atualizar.
            </p>
          </div>
        </section>
      )}

      {aba === "fidelidade" && (
        <section>
          <h2>Fidelidade</h2>
          <p className="painel-dica">
            {resumo?.clientes_fidelidade ?? 0} clientes na cartela · {resumo?.brindes_dados ?? 0}{" "}
            brindes já dados. Pedido pelo site entra sozinho. Pedido que chegou pelo zap ou no
            balcão, você soma aqui embaixo.
          </p>

          <div className="painel-form" style={{ marginBottom: "1rem" }}>
            <h3 style={{ fontSize: "1rem", marginBottom: "0.6rem" }}>
              Somar selo de quem pediu no zap
            </h3>
            <div className="duas-colunas">
              <div className="campo">
                <label htmlFor="selo-tel">whatsapp do cliente</label>
                <input
                  id="selo-tel"
                  value={seloTel}
                  onChange={(e) => setSeloTel(e.target.value)}
                  placeholder="(18) 99999-0000"
                  inputMode="tel"
                />
              </div>
              <div className="campo">
                <label htmlFor="selo-qtd">quantos lanches</label>
                <input
                  id="selo-qtd"
                  value={seloQtd}
                  onChange={(e) => setSeloQtd(e.target.value)}
                  inputMode="numeric"
                  placeholder="1"
                />
              </div>
            </div>
            <div className="campo">
              <label htmlFor="selo-nome">nome (opcional)</label>
              <input
                id="selo-nome"
                value={seloNome}
                onChange={(e) => setSeloNome(e.target.value)}
                placeholder="Como você chama ele"
              />
            </div>
            <button
              className="botao botao-brasa"
              style={{ width: "100%" }}
              onClick={async () => {
                setSeloMsg("");
                try {
                  const r = await banco.darSelo(
                    pin,
                    seloTel,
                    seloNome,
                    Math.max(1, parseInt(seloQtd || "1", 10))
                  );
                  setSeloMsg(
                    `Somei. Agora está com ${r.selos} de 10.${
                      r.brinde_liberado ? " Pode dar o lanche grátis." : ""
                    }`
                  );
                  setSeloTel("");
                  setSeloNome("");
                  setSeloQtd("1");
                  setClientes(await banco.fidelidade(pin));
                  setResumo(await banco.resumoPainel(pin));
                } catch (e) {
                  setSeloMsg(e instanceof Error ? e.message : "Não deu pra somar.");
                }
              }}
            >
              somar selo
            </button>
            {seloMsg && (
              <p className="micro" style={{ textAlign: "left" }}>
                {seloMsg}
              </p>
            )}
          </div>
          <div className="lista-pedidos">
            {clientes.map((c) => (
              <article className="cartao-pedido" key={c.telefone}>
                <div className="cartao-pedido-topo">
                  <div>
                    <strong>{c.nome || "sem nome"}</strong>
                    <span className="etiqueta">{telefoneBonito(c.telefone)}</span>
                  </div>
                  <strong>{c.selos}/10</strong>
                </div>
                <div className="selos" style={{ margin: "0.5rem 0 0" }}>
                  {Array.from({ length: 10 }).map((_, i) => (
                    <span key={i} className="selo" data-cheio={i < c.selos ? "sim" : "nao"}>
                      {i + 1}
                    </span>
                  ))}
                </div>
                {c.resgatados > 0 && (
                  <p className="cartao-pedido-cliente">já ganhou {c.resgatados} brinde(s)</p>
                )}
                {c.selos >= 10 && (
                  <div className="cartao-pedido-acoes">
                    <button
                      className="botao botao-brasa"
                      onClick={async () => {
                        if (!window.confirm(`Dar o lanche grátis pra ${c.nome || c.telefone}?`))
                          return;
                        await banco.resgatarBrinde(pin, c.telefone);
                        setClientes(await banco.fidelidade(pin));
                        setResumo(await banco.resumoPainel(pin));
                        setAviso("Brinde entregue e cartela reiniciada.");
                      }}
                    >
                      entregar o brinde
                    </button>
                  </div>
                )}
              </article>
            ))}
            {clientes.length === 0 && <p className="vazio">Ninguém na cartela ainda.</p>}
          </div>
        </section>
      )}

      {aba === "ajustes" && (
        <section>
          <h2>Ajustes</h2>
          <div className="painel-form">
            <div className="campo">
              <label htmlFor="novo">nova senha do painel</label>
              <input
                id="novo"
                type="password"
                inputMode="numeric"
                value={pinNovo}
                onChange={(e) => setPinNovo(e.target.value)}
                placeholder="pelo menos 4 dígitos"
              />
            </div>
            <button
              className="botao botao-brasa"
              style={{ width: "100%" }}
              onClick={async () => {
                try {
                  await banco.trocarPin(pin, pinNovo);
                  setPin(pinNovo);
                  window.localStorage.setItem("du:pin", pinNovo);
                  setPinNovo("");
                  setAviso("Senha trocada. Anota aí em algum lugar.");
                } catch (e) {
                  setAviso(e instanceof Error ? e.message : "Não deu pra trocar.");
                }
              }}
            >
              trocar senha
            </button>
            <p className="micro">
              Essa senha fica salva só neste celular. Se trocar de aparelho, digita de novo.
              <br />
              Preço do cardápio e texto dos lanches: é rapidinho, chama que eu ajusto.
            </p>
          </div>
        </section>
      )}

      <footer className="painel-rodape">
        <a href="/">← ver o site</a>
      </footer>
    </main>
  );
}
