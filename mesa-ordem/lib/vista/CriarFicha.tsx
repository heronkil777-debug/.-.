"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { mandar } from "../http";
import {
  ATRIBUTOS,
  CLASSES,
  NEX_VALORES,
  PERICIAS,
  derivados,
  dadosDoAtributo,
  type Atributo,
  type Classe,
} from "../regras";

/** O jogador monta a própria ficha: classe, atributos e perícias. */
export function CriarFicha() {
  const router = useRouter();
  const [passo, setPasso] = useState(0);
  const [nome, setNome] = useState("");
  const [jogador, setJogador] = useState("");
  const [classe, setClasse] = useState<Classe>("combatente");
  const [nex, setNex] = useState(5);
  const [origem, setOrigem] = useState("");
  const [pontos, setPontos] = useState<Record<Atributo, number>>({
    agilidade: 1,
    forca: 1,
    intelecto: 1,
    presenca: 1,
    vigor: 1,
  });
  const [baixou, setBaixou] = useState<Atributo | null>(null);
  const [treinadas, setTreinadas] = useState<string[]>([]);
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);

  const gastos = ATRIBUTOS.reduce((soma, a) => soma + (pontos[a.chave] - 1), 0);
  const extras = baixou ? 1 : 0;
  const disponiveis = 4 + extras - gastos;

  const ficha = useMemo(
    () => ({
      classe,
      nex,
      agilidade: pontos.agilidade,
      forca: pontos.forca,
      intelecto: pontos.intelecto,
      presenca: pontos.presenca,
      vigor: pontos.vigor,
    }),
    [classe, nex, pontos],
  );
  const d = derivados(ficha);

  // quantas perícias a classe dá (o livro soma o Intelecto)
  const quantasPericias =
    classe === "especialista"
      ? 7 + pontos.intelecto
      : classe === "ocultista"
        ? 2 + 3 + pontos.intelecto
        : 2 + 3 + pontos.intelecto;

  function mexer(a: Atributo, delta: number) {
    const atual = pontos[a];
    const novo = atual + delta;
    if (novo < 0 || novo > 3) return;
    if (delta > 0 && disponiveis <= 0) return;
    setPontos({ ...pontos, [a]: novo });
    if (novo === 0) {
      setBaixou(a);
      setPontos((p) => ({ ...p, [a]: 0 }));
    }
  }

  async function criar() {
    setErro("");
    setIndo(true);
    try {
      const r = await mandar<{ personagem: { id: string } }>("/api/personagem", "POST", {
        nome: nome.trim() || "Novo agente",
        jogador,
        classe,
        nex,
        origem,
        ...pontos,
      });
      const id = r.personagem.id;
      // perícias escolhidas na criação já entram treinadas
      const escolhidas = treinadas.length
        ? treinadas
        : classe === "ocultista"
          ? ["Ocultismo", "Vontade"]
          : [];
      if (escolhidas.length) {
        await mandar("/api/ficha/array", "PUT", {
          tabela: "pericia",
          personagem: id,
          linhas: escolhidas.map((nomePericia) => ({ nome: nomePericia, grau: 1 })),
        });
      }
      router.replace("/f");
      router.refresh();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setIndo(false);
    }
  }

  const passos = ["Quem é", "Classe e NEX", "Atributos", "Perícias"];

  return (
    <div style={{ maxWidth: "46rem", margin: "0 auto" }}>
      {erro ? <div className="aviso erro">{erro}</div> : null}

      <div className="linha" style={{ gap: "0.3rem", marginBottom: "0.8rem" }}>
        {passos.map((p, i) => (
          <button
            key={p}
            className={i === passo ? "principal pequeno" : "pequeno"}
            onClick={() => setPasso(i)}
            disabled={i > passo && !nome.trim()}
          >
            {i + 1}. {p}
          </button>
        ))}
      </div>

      {passo === 0 ? (
        <div className="cartao">
          <h2 style={{ marginBottom: "0.6rem" }}>Quem é o seu agente?</h2>
          <div className="campo">
            <label htmlFor="nome">Nome do personagem</label>
            <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus placeholder="ex.: Bruna Vidal" />
          </div>
          <div className="campo">
            <label htmlFor="jogador">Seu nome (jogador)</label>
            <input id="jogador" value={jogador} onChange={(e) => setJogador(e.target.value)} placeholder="ex.: Bruna" />
          </div>
          <div className="campo">
            <label htmlFor="origem">Origem (o que você era antes)</label>
            <input id="origem" value={origem} onChange={(e) => setOrigem(e.target.value)} placeholder="militar, médico, universitário…" />
          </div>
          <button className="principal" disabled={!nome.trim()} onClick={() => setPasso(1)}>
            continuar
          </button>
        </div>
      ) : null}

      {passo === 1 ? (
        <div className="cartao">
          <h2 style={{ marginBottom: "0.6rem" }}>Classe e exposição</h2>
          <div className="grade grade-3">
            {Object.entries(CLASSES).map(([chave, c]) => (
              <button
                key={chave}
                onClick={() => setClasse(chave as Classe)}
                style={{
                  display: "block",
                  textAlign: "left",
                  borderColor: classe === chave ? "var(--tinta)" : undefined,
                  background: classe === chave ? "var(--papel-fundo)" : undefined,
                  padding: "0.7rem",
                }}
              >
                <b style={{ display: "block", fontSize: "0.98rem" }}>{c.nome}</b>
                <span className="fraco" style={{ fontSize: "0.8rem" }}>{c.resumo}</span>
                <span className="fraco" style={{ display: "block", fontSize: "0.76rem", marginTop: "0.3rem" }}>
                  {c.pvInicial}+VIG PV · {c.sanInicial} SAN
                </span>
              </button>
            ))}
          </div>

          <div className="campo" style={{ marginTop: "0.7rem" }}>
            <label htmlFor="nex">NEX (normalmente começa em 5%)</label>
            <select id="nex" value={nex} onChange={(e) => setNex(Number(e.target.value))}>
              {NEX_VALORES.map((n) => (
                <option key={n} value={n}>{n}%</option>
              ))}
            </select>
          </div>

          <div className="linha" style={{ marginTop: "0.3rem" }}>
            <button onClick={() => setPasso(0)}>voltar</button>
            <button className="principal" onClick={() => setPasso(2)}>continuar</button>
          </div>
        </div>
      ) : null}

      {passo === 2 ? (
        <div className="cartao">
          <div className="entre linha" style={{ marginBottom: "0.5rem" }}>
            <h2>Distribua os atributos</h2>
            <span className={disponiveis === 0 ? "etiqueta verde" : "etiqueta amarelo"}>
              {disponiveis} ponto{disponiveis === 1 ? "" : "s"} para gastar
            </span>
          </div>
          <p className="fraco" style={{ fontSize: "0.82rem" }}>
            Todos começam em 1. Você tem 4 pontos, e o máximo na criação é 3. Zerar um atributo
            devolve 1 ponto — mas aí você rola 2d20 e fica com o pior.
          </p>

          <div className="grade grade-4" style={{ marginTop: "0.5rem" }}>
            {ATRIBUTOS.map((a) => {
              const valor = pontos[a.chave];
              const { dados, melhor } = dadosDoAtributo(valor);
              return (
                <div className="atributo" key={a.chave} title={a.faz}>
                  <div className="sigla">{a.curto}</div>
                  <div className="num">{valor}</div>
                  <div className="dados">{dados}d20 {melhor ? "maior" : "pior"}</div>
                  <div className="passo">
                    <button onClick={() => mexer(a.chave, -1)} disabled={valor <= 0}>−</button>
                    <button onClick={() => mexer(a.chave, 1)} disabled={valor >= 3 || disponiveis <= 0}>+</button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pilha" style={{ marginTop: "0.7rem" }}>
            <div className="recurso pv">
              <div className="rotulo"><span>Vida</span><span>no NEX {nex}%</span></div>
              <div className="valor"><span style={{ fontSize: "1.5rem", fontWeight: 750 }}>{d.pvMax}</span></div>
            </div>
            <div className="recurso pe">
              <div className="rotulo"><span>Esforço</span><span>por turno {d.limitePe}</span></div>
              <div className="valor"><span style={{ fontSize: "1.5rem", fontWeight: 750 }}>{d.peMax}</span></div>
            </div>
            <div className="recurso san">
              <div className="rotulo"><span>Sanidade</span><span>Outro Lado</span></div>
              <div className="valor"><span style={{ fontSize: "1.5rem", fontWeight: 750 }}>{d.sanMax}</span></div>
            </div>
            <div className="recurso def">
              <div className="rotulo"><span>Defesa</span><span>10 + AGI</span></div>
              <div className="valor"><span style={{ fontSize: "1.5rem", fontWeight: 750 }}>{d.defesa}</span></div>
            </div>
          </div>

          <div className="linha" style={{ marginTop: "0.6rem" }}>
            <button onClick={() => setPasso(1)}>voltar</button>
            <button className="principal" onClick={() => setPasso(3)} disabled={disponiveis !== 0}>
              {disponiveis === 0 ? "continuar" : `faltam ${disponiveis} ponto(s)`}
            </button>
          </div>
        </div>
      ) : null}

      {passo === 3 ? (
        <div className="cartao">
          <div className="entre linha" style={{ marginBottom: "0.4rem" }}>
            <h2>Escolha as perícias treinadas</h2>
            <span className="etiqueta">{treinadas.length} de {quantasPericias}</span>
          </div>
          <p className="fraco" style={{ fontSize: "0.82rem" }}>
            {classe === "ocultista"
              ? "Ocultismo e Vontade vêm junto com a classe. "
              : ""}
            Cada perícia treinada soma +5 no teste. Você pode completar depois na ficha.
          </p>

          <div style={{ maxHeight: "22rem", overflow: "auto", marginTop: "0.5rem" }}>
            {PERICIAS.map((x) => {
              const marcada = treinadas.includes(x.nome);
              const cheio = treinadas.length >= quantasPericias;
              return (
                <button
                  key={x.nome}
                  onClick={() =>
                    setTreinadas((atual) =>
                      marcada ? atual.filter((n) => n !== x.nome) : [...atual, x.nome],
                    )
                  }
                  disabled={!marcada && cheio}
                  style={{
                    display: "flex",
                    width: "100%",
                    justifyContent: "space-between",
                    marginBottom: "0.2rem",
                    background: marcada ? "var(--tinta)" : undefined,
                    color: marcada ? "var(--papel-alto)" : undefined,
                    borderColor: marcada ? "var(--tinta)" : undefined,
                  }}
                >
                  <span>{x.nome}</span>
                  <span style={{ fontSize: "0.74rem", opacity: 0.7 }}>
                    {x.atributo.slice(0, 3).toUpperCase()}
                    {x.somenteTreinada ? " · só treinado" : ""}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="linha" style={{ marginTop: "0.7rem" }}>
            <button onClick={() => setPasso(2)}>voltar</button>
            <button className="principal" onClick={criar} disabled={indo}>
              {indo ? "criando…" : "criar minha ficha"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
