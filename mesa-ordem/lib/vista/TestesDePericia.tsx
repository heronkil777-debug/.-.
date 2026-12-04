"use client";

import { useMemo, useState } from "react";
import { mandar } from "../http";
import { DTS, PERICIAS, dadosDoAtributo, nomeDeGrau } from "../regras";
import type { Pericia, Personagem } from "../tipos";

type Props = {
  /** as fichas que este papel pode testar (o mestre vê todas, o jogador só a dele) */
  personagens: Personagem[];
  /** perícias de todos, filtradas por ficha na hora */
  pericias: Pericia[];
  /** ficha sugerida quando só existe uma */
  personagemInicial?: string;
  /** mostra o seletor de quem rola (o mestre tem mais de uma ficha na mesa) */
  escolherQuem?: boolean;
  /** DT que já vem escolhida (0 = sem DT). Quem decide a dificuldade é o mestre. */
  dtPadrao?: number;
};

type Resultado = {
  total: number;
  detalhe: string;
  rotulo: string;
  pericia: string;
  grau: number;
  quem: string;
};

/**
 * O teste de perícia de verdade, fora da ficha: 1d20 por ponto do atributo
 * (fica o maior), +5/+10/+15 conforme o treinamento — e a rolagem entra no
 * histórico da mesa, então o mestre vê o resultado sem perguntar.
 *
 * O grau não vem do navegador: o servidor lê a perícia gravada na ficha, para
 * ninguém somar bônus que não tem.
 */
export function TestesDePericia({
  personagens,
  pericias,
  personagemInicial,
  escolherQuem,
  dtPadrao = 15,
}: Props) {
  const [quem, setQuem] = useState(
    personagemInicial ?? (personagens.length === 1 ? personagens[0].id : ""),
  );
  const [pericia, setPericia] = useState("Percepção");
  const [dt, setDt] = useState(dtPadrao);
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState("");
  const [ultimo, setUltimo] = useState<Resultado | null>(null);
  const [historico, setHistorico] = useState<Resultado[]>([]);

  const ficha = personagens.find((p) => p.id === quem) ?? null;

  const graus = useMemo(() => {
    const mapa = new Map<string, number>();
    for (const p of pericias) {
      if (p.personagem_id === quem) mapa.set(p.nome, p.grau);
    }
    return mapa;
  }, [pericias, quem]);

  const info = PERICIAS.find((p) => p.nome === pericia) ?? PERICIAS[0];
  const grau = graus.get(info.nome) ?? 0;
  const valorAtributo = ficha ? (ficha[info.atributo] as number) : 0;
  const { dados, melhor } = dadosDoAtributo(valorAtributo);

  async function rolar() {
    if (!ficha) return;
    setErro("");
    setIndo(true);
    try {
      const r = await mandar<{ total: number; detalhe: string; rotulo: string }>("/api/rolar", "POST", {
        tipo: "pericia",
        personagem: ficha.id,
        pericia: info.nome,
        grau,
        atributo: info.atributo,
      });
      const linha: Resultado = {
        total: r.total,
        detalhe: r.detalhe,
        rotulo: r.rotulo,
        pericia: info.nome,
        grau,
        quem: ficha.nome,
      };
      setUltimo(linha);
      setHistorico((h) => [linha, ...h].slice(0, 8));
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setIndo(false);
    }
  }

  if (!personagens.length) {
    return (
      <div className="vazio">
        Nenhuma ficha na mesa ainda. Quando um jogador criar a ficha dele, os testes aparecem aqui.
      </div>
    );
  }

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}

      <div className="cartao">
        <div className="cartao-titulo">
          <h2>Teste de perícia</h2>
          <span className="fraco" style={{ fontSize: "0.78rem" }}>
            o maior d20 + treino
          </span>
        </div>

        {escolherQuem && personagens.length > 1 ? (
          <div className="campo">
            <label htmlFor="teste-quem">quem está testando</label>
            <select id="teste-quem" value={quem} onChange={(e) => setQuem(e.target.value)}>
              <option value="">escolher a ficha…</option>
              {personagens.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                  {p.jogador ? ` — ${p.jogador}` : ""}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div className="grade grade-2">
          <div className="campo">
            <label htmlFor="teste-pericia">perícia</label>
            <select id="teste-pericia" value={info.nome} onChange={(e) => setPericia(e.target.value)}>
              {PERICIAS.map((p) => {
                const g = graus.get(p.nome) ?? 0;
                return (
                  <option key={p.nome} value={p.nome}>
                    {p.nome}
                    {g ? ` · ${nomeDeGrau(g)}` : ""}
                    {p.somenteTreinada && !g ? " · só treinado" : ""}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="campo">
            <label htmlFor="teste-dt">dificuldade (DT)</label>
            <select id="teste-dt" value={dt} onChange={(e) => setDt(Number(e.target.value))}>
              {DTS.map((d) => (
                <option key={d.valor} value={d.valor}>
                  {d.valor} · {d.nome}
                </option>
              ))}
              <option value={0}>sem DT (só ver o número)</option>
            </select>
          </div>
        </div>

        <div className="linha" style={{ marginBottom: "0.6rem" }}>
          <span className="etiqueta">
            {dados}d20 {melhor ? "(fica o maior)" : "(fica o menor)"}
          </span>
          <span className="etiqueta">{grau ? `+${[0, 5, 10, 15][grau]} ${nomeDeGrau(grau)}` : "sem treino"}</span>
          <span className="fraco" style={{ fontSize: "0.78rem" }}>
            {info.atributo.slice(0, 3).toUpperCase()} {valorAtributo}
          </span>
        </div>

        <button
          className="principal"
          style={{ width: "100%" }}
          disabled={indo || !ficha}
          onClick={() => void rolar()}
        >
          {indo ? "rolando…" : ficha ? `rolar ${info.nome} de ${ficha.nome}` : "escolha a ficha"}
        </button>

        {ultimo ? (
          <div className="resultado-dado" style={{ marginTop: "0.7rem" }}>
            <span className="total">{ultimo.total}</span>
            <span className="detalhe">
              <b>{ultimo.rotulo}</b> · {ultimo.detalhe}
              {dt
                ? ultimo.total >= dt
                  ? ` — passou (DT ${dt})`
                  : ` — não passou (DT ${dt})`
                : ""}
            </span>
          </div>
        ) : (
          <p className="fraco" style={{ fontSize: "0.8rem", marginTop: "0.6rem" }}>
            Escolhe a perícia e rola. O resultado vai para o histórico da mesa, então quem rolar pelo
            celular aparece aqui e no painel do mestre.
            {dt === 0 ? " Quem decide a dificuldade é o mestre: role e mande o número." : ""}
          </p>
        )}
      </div>

      {historico.length ? (
        <div className="cartao" style={{ marginTop: "0.7rem" }}>
          <div className="cartao-titulo">
            <h2>Testes nesta tela</h2>
          </div>
          {historico.map((r, i) => (
            <div
              key={`${r.pericia}-${i}-${r.total}`}
              className="linha entre"
              style={{
                gap: "0.6rem",
                alignItems: "baseline",
                padding: "0.35rem 0",
                borderBottom: i < historico.length - 1 ? "1px solid var(--linha)" : "none",
              }}
            >
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: "0.86rem" }}>
                  {r.quem} · {r.pericia}
                  {r.grau ? ` (${nomeDeGrau(r.grau)})` : ""}
                </b>
                <div className="fraco" style={{ fontSize: "0.76rem" }}>{r.detalhe}</div>
              </div>
              <span className="total" style={{ fontSize: "1.4rem", fontWeight: 750 }}>
                {r.total}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
