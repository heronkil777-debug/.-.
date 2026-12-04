"use client";

import { useMemo, useState } from "react";
import { mandar } from "../http";
import type { Ameaca, Combate as CombateTipo, Participante, Personagem } from "../tipos";

/** o que uma Ação Especial de Defesa faz, escrito como o livro escreve */
const REACOES_DA_TELA = [
  { chave: "nenhuma", nome: "sem reação", curto: "Defesa pura" },
  { chave: "bloqueio", nome: "bloquear", curto: "tira o dano igual ao bônus de Fortitude" },
  { chave: "esquiva", nome: "esquivar", curto: "soma Reflexos na Defesa" },
  { chave: "contra-ataque", nome: "contra-atacar", curto: "só se o golpe errar" },
] as const;

type Props = {
  combate: CombateTipo | null;
  participantes: Participante[];
  personagens: Personagem[];
  ameacas: Ameaca[];
  /** o combate mais recente já encerrado — de onde sai o "retomar" */
  ultimo: { combate: CombateTipo; participantes: Participante[] } | null;
  aoMudar: () => void;
};

export function Rastreador({ combate, participantes, personagens, ameacas, ultimo, aoMudar }: Props) {
  const [erro, setErro] = useState("");
  const [novo, setNovo] = useState({ nome: "", pv: "10", iniciativa: "" });
  const [puxando, setPuxando] = useState("");
  const [confirmandoEncerrar, setConfirmandoEncerrar] = useState(false);

  /* ataque: quem bate, quem leva, a reação do alvo e o dano */
  const [atk, setAtk] = useState({
    atacante: "",
    alvo: "",
    reacao: "nenhuma" as "nenhuma" | "bloqueio" | "esquiva" | "contra-ataque",
    dano: "1d6",
    bonusAtaque: "",
    bonusReacao: "",
  });
  const [ataque, setAtaque] = useState<{
    detalhe: string;
    acertou: boolean;
    dano: number;
    danoBruto: number;
    reducao: number;
    defesa: number;
    ataque: number;
    contraAtaque: boolean;
    aviso?: string | null;
  } | null>(null);

  const ordenados = useMemo(
    () => [...participantes].sort((a, b) => b.iniciativa - a.iniciativa || a.nome.localeCompare(b.nome)),
    [participantes],
  );

  async function agir(corpo: Record<string, unknown>) {
    setErro("");
    try {
      await mandar("/api/combate", "POST", corpo);
      aoMudar();
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  if (!combate) {
    return (
      <div className="cartao">
        <h2 style={{ marginBottom: "0.4rem" }}>Nenhum combate agora</h2>
        <p className="fraco" style={{ marginBottom: "0.8rem" }}>
          Ao começar, eu puxo todo mundo da mesa na ordem de iniciativa com o PV direto da ficha.
          Daí em diante é só tirar vida aqui dentro: o número volta para a ficha do jogador.
        </p>

        {ultimo ? (
          <div className="voltar-combate">
            <div>
              <div className="minusculo">encerrado sem querer?</div>
              <p style={{ fontSize: "0.86rem", marginBottom: "0.45rem" }}>
                O último combate (rodada {ultimo.combate.rodada}, {ultimo.participantes.length} na
                ordem) está guardado com a ordem, a vida e as condições do jeito que estavam.
              </p>
              <button
                className="principal"
                onClick={() => void agir({ acao: "retomar", id: ultimo.combate.id })}
              >
                retomar o último combate
              </button>
            </div>
            <p className="fraco" style={{ fontSize: "0.78rem", marginTop: "0.45rem" }}>
              Começar um combate novo abre a ordem do zero (todo mundo com o PV atual da ficha).
            </p>
            <button className="pequeno" style={{ marginTop: "0.4rem" }} onClick={() => void agir({ acao: "comecar" })}>
              começar um combate novo
            </button>
          </div>
        ) : (
          <button className="principal" onClick={() => void agir({ acao: "comecar" })}>
            começar combate
          </button>
        )}

        {erro ? <div className="aviso erro" style={{ marginTop: "0.6rem" }}>{erro}</div> : null}
      </div>
    );
  }

  const vivos = ordenados.filter((x) => x.pv > 0).length;

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}

      <div className="cartao">
        <div className="entre linha">
          <div>
            <div className="minusculo">rodada</div>
            <div style={{ fontSize: "1.8rem", fontWeight: 750, lineHeight: 1.1 }}>{combate.rodada}</div>
          </div>
          <div className="linha">
            <button onClick={() => agir({ acao: "rodada", passo: -1 })} disabled={combate.rodada <= 1}>
              −1
            </button>
            <button className="principal" onClick={() => agir({ acao: "rodada", passo: 1 })}>
              próxima rodada
            </button>
            <button className="perigo" onClick={() => setConfirmandoEncerrar(true)}>
              encerrar
            </button>
          </div>
        </div>

        <div className="linha" style={{ marginTop: "0.4rem", gap: "0.4rem" }}>
          <span className="etiqueta">{ordenados.length} na ordem</span>
          <span className="etiqueta verde">{vivos} de pé</span>
          <span className="etiqueta verm">{ordenados.length - vivos} caídos</span>
        </div>

        {confirmandoEncerrar ? (
          <div className="aviso erro" style={{ marginTop: "0.55rem" }}>
            <p style={{ fontWeight: 650, marginBottom: "0.3rem" }}>Encerrar o combate?</p>
            <p style={{ fontSize: "0.82rem", marginBottom: "0.5rem" }}>
              A ordem, a rodada e as condições saem da tela. Dá para retomar depois, mas o certo é
              só quando a luta acabou.
            </p>
            <div className="linha">
              <button
                className="perigo"
                onClick={() => {
                  setConfirmandoEncerrar(false);
                  void agir({ acao: "encerrar" });
                }}
              >
                encerrar mesmo assim
              </button>
              <button className="pequeno" onClick={() => setConfirmandoEncerrar(false)}>
                continuar a luta
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="lista" style={{ marginTop: "0.7rem" }}>
        {ordenados.map((x, i) => {
          const ficha = personagens.find((p) => p.id === x.personagem_id);
          return (
            <div
              className={`lutador ${x.pv <= 0 ? "morto" : ""} ${x.inimigo ? "inimigo" : ""} ${i === 0 ? "vez" : ""}`}
              key={x.id}
            >
              <div className="iniciativa">
                <label style={{ fontSize: "0.6rem" }}>inic.</label>
                <input
                  value={x.iniciativa}
                  inputMode="numeric"
                  aria-label={`iniciativa de ${x.nome}`}
                  onChange={(e) => void agir({ acao: "atualizar", id: x.id, iniciativa: Number(e.target.value.replace(/\D/g, "")) || 0 })}
                />
              </div>

              <div className="quem" style={{ minWidth: 0 }}>
                <div className="linha" style={{ gap: "0.35rem" }}>
                  <b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {x.nome}
                  </b>
                  {ficha ? <span className="etiqueta">jogador</span> : <span className="etiqueta verm">inimigo</span>}
                  {x.pv <= 0 ? <span className="etiqueta verm">caído</span> : null}
                  {x.reacao_rodada === combate.rodada ? (
                    <span className="etiqueta amarelo" title="já usou bloquear/esquivar/contra-atacar nesta rodada">
                      reação usada
                    </span>
                  ) : null}
                </div>
                <input
                  className="condicoes"
                  placeholder="condições (sangrando, atordoado…)"
                  value={x.condicoes}
                  onChange={(e) => void agir({ acao: "atualizar", id: x.id, condicoes: e.target.value })}
                />
              </div>

              <div className="vida">
                <button
                  className="pequeno"
                  title="tirar 1"
                  onClick={() => void agir({ acao: "atualizar", id: x.id, pv: Math.max(0, x.pv - 1) })}
                >
                  −1
                </button>
                <button
                  className="pequeno"
                  title="tirar 5"
                  onClick={() => void agir({ acao: "atualizar", id: x.id, pv: Math.max(0, x.pv - 5) })}
                >
                  −5
                </button>
                <input
                  value={x.pv}
                  inputMode="numeric"
                  aria-label={`PV de ${x.nome}`}
                  onChange={(e) => void agir({ acao: "atualizar", id: x.id, pv: Number(e.target.value.replace(/\D/g, "")) || 0 })}
                />
                <span className="de">/ {x.pv_max}</span>
                <button
                  className="pequeno"
                  title="devolver 1"
                  onClick={() => void agir({ acao: "atualizar", id: x.id, pv: Math.min(x.pv_max, x.pv + 1) })}
                >
                  +1
                </button>
                <button
                  className="fantasma pequeno"
                  title="tirar da ordem"
                  onClick={() => void agir({ acao: "remover", id: x.id })}
                >
                  ✕
                </button>
              </div>
            </div>
          );
        })}

        {ordenados.length === 0 ? <div className="vazio">a ordem está vazia</div> : null}
      </div>

      {/* ATACAR: o site rola o ataque contra a Defesa e aplica a reação */}
      <div className="cartao" style={{ marginTop: "0.7rem" }}>
        <div className="cartao-titulo">
          <h2>Atacar</h2>
          <span className="fraco" style={{ fontSize: "0.78rem" }}>
            rola o ataque, desconta o dano e respeita o bloqueio
          </span>
        </div>

        <div className="grade grade-2" style={{ gap: "0.5rem" }}>
          <div className="campo">
            <label htmlFor="atk-quem">quem ataca</label>
            <select
              id="atk-quem"
              value={atk.atacante}
              onChange={(e) => setAtk({ ...atk, atacante: e.target.value })}
            >
              <option value="">ameaça / bônus digitado</option>
              {ordenados.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome}
                </option>
              ))}
            </select>
            {!atk.atacante ? (
              <input
                placeholder="bônus do ataque (ex.: 12)"
                inputMode="numeric"
                value={atk.bonusAtaque}
                onChange={(e) => setAtk({ ...atk, bonusAtaque: e.target.value.replace(/\D/g, "") })}
                style={{ marginTop: "0.3rem" }}
              />
            ) : null}
          </div>

          <div className="campo">
            <label htmlFor="atk-alvo">quem leva</label>
            <select id="atk-alvo" value={atk.alvo} onChange={(e) => setAtk({ ...atk, alvo: e.target.value })}>
              <option value="">escolher…</option>
              {ordenados.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nome} · Def {x.defesa ?? 10} · {x.pv} PV
                </option>
              ))}
            </select>
          </div>

          <div className="campo">
            <label htmlFor="atk-reacao">reação do alvo</label>
            <select
              id="atk-reacao"
              value={atk.reacao}
              onChange={(e) => setAtk({ ...atk, reacao: e.target.value as typeof atk.reacao })}
            >
              {REACOES_DA_TELA.map((r) => (
                <option key={r.chave} value={r.chave}>
                  {r.nome} — {r.curto}
                </option>
              ))}
            </select>
            <input
              placeholder="bônus da perícia (só se não houver ficha)"
              inputMode="numeric"
              value={atk.bonusReacao}
              onChange={(e) => setAtk({ ...atk, bonusReacao: e.target.value.replace(/\D/g, "") })}
              style={{ marginTop: "0.3rem", fontSize: "0.8rem" }}
            />
          </div>

          <div className="campo">
            <label htmlFor="atk-dano">dano se acertar</label>
            <input
              id="atk-dano"
              placeholder="2d6+3"
              value={atk.dano}
              onChange={(e) => setAtk({ ...atk, dano: e.target.value })}
            />
          </div>
        </div>

        <button
          className="principal"
          style={{ marginTop: "0.5rem" }}
          disabled={!atk.alvo}
          onClick={async () => {
            setErro("");
            const r = await mandar<{
              detalhe: string;
              acertou: boolean;
              dano: number;
              danoBruto: number;
              reducao: number;
              defesa: number;
              ataque: number;
              contraAtaque: boolean;
              aviso?: string | null;
            }>("/api/combate", "POST", {
              acao: "atacar",
              atacante: atk.atacante || undefined,
              bonusAtaque: Number(atk.bonusAtaque) || 0,
              alvo: atk.alvo,
              reacao: atk.reacao,
              bonusReacao: Number(atk.bonusReacao) || 0,
              dano: atk.dano,
            }).catch((e: Error) => {
              setErro(e.message);
              return null;
            });
            if (r) {
              setAtaque(r);
              aoMudar();
            }
          }}
        >
          rolar o ataque
        </button>

        {ataque ? (
          <div
            className={`resultado-ataque ${ataque.acertou ? "acertou" : "errou"}`}
            style={{ marginTop: "0.5rem" }}
          >
            <div className="linha" style={{ gap: "0.5rem", alignItems: "baseline" }}>
              <b>{ataque.acertou ? "acertou" : "errou"}</b>
              <span className="fraco" style={{ fontSize: "0.8rem" }}>
                ataque {ataque.ataque} contra Defesa {ataque.defesa}
              </span>
            </div>
            {ataque.acertou ? (
              <p style={{ fontSize: "0.86rem", margin: "0.2rem 0 0" }}>
                {ataque.danoBruto} de dano
                {ataque.reducao > 0 ? (
                  <>
                    {" "}− <b>{ataque.reducao} de bloqueio</b> = <b>{ataque.dano}</b>
                  </>
                ) : null}
              </p>
            ) : null}
            {ataque.contraAtaque ? (
              <p style={{ fontSize: "0.86rem", margin: "0.2rem 0 0" }}>
                o alvo pode <b>contra-atacar</b> agora — role o ataque dele
              </p>
            ) : null}
            {ataque.aviso ? (
              <p className="aviso aviso-reacao" style={{ fontSize: "0.8rem", margin: "0.35rem 0 0" }}>
                {ataque.aviso}
              </p>
            ) : null}
            <p className="fraco" style={{ fontSize: "0.76rem", margin: "0.25rem 0 0" }}>
              {ataque.detalhe}
            </p>
          </div>
        ) : null}
      </div>

      {/* puxar da ficha ou da biblioteca */}
      <div className="grade grade-2" style={{ marginTop: "0.7rem" }}>
        <div className="cartao">
          <div className="cartao-titulo">
            <h2>Puxar da mesa</h2>
          </div>
          <div className="lista">
            {personagens.map((p) => {
              const ja = participantes.some((x) => x.personagem_id === p.id);
              return (
                <div className="item-lista" key={p.id}>
                  <div className="nome">
                    <b>{p.nome}</b>
                    <span>{p.jogador || "sem jogador"}</span>
                  </div>
                  <button
                    className="pequeno"
                    disabled={ja}
                    onClick={() =>
                      void agir({
                        acao: "incluir",
                        participante: { personagem_id: p.id, nome: p.nome, iniciativa: 0 },
                      })
                    }
                  >
                    {ja ? "na ordem" : "pôr na ordem"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="cartao">
          <div className="cartao-titulo">
            <h2>Inimigo</h2>
            <span className="fraco" style={{ fontSize: "0.78rem" }}>da biblioteca ou na mão</span>
          </div>

          <div className="campo">
            <label htmlFor="ameaca">da biblioteca</label>
            <select
              id="ameaca"
              value={puxando}
              onChange={(e) => setPuxando(e.target.value)}
            >
              <option value="">escolher ameaça…</option>
              {ameacas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome} {a.vd ? `(VD ${a.vd})` : ""} · {a.pv} PV · Def {a.defesa}
                </option>
              ))}
            </select>
          </div>
          <button
            className="pequeno"
            disabled={!puxando}
            onClick={() => {
              const a = ameacas.find((x) => x.id === puxando);
              if (!a) return;
              void agir({
                acao: "incluir",
                participante: { nome: a.nome, pv: a.pv, pv_max: a.pv, inimigo: true, iniciativa: 0 },
              });
              setPuxando("");
            }}
          >
            pôr a ameaça na ordem
          </button>

          <div style={{ marginTop: "0.8rem", borderTop: "1px solid var(--linha)", paddingTop: "0.6rem" }}>
            <div className="linha">
              <input
                placeholder="nome do inimigo"
                value={novo.nome}
                onChange={(e) => setNovo({ ...novo, nome: e.target.value })}
                style={{ flex: 2 }}
              />
              <input
                placeholder="PV"
                inputMode="numeric"
                value={novo.pv}
                onChange={(e) => setNovo({ ...novo, pv: e.target.value.replace(/\D/g, "") })}
                style={{ width: "4.5rem" }}
              />
            </div>
            <button
              className="pequeno"
              style={{ marginTop: "0.4rem", width: "100%", justifyContent: "center" }}
              disabled={!novo.nome.trim()}
              onClick={() => {
                const pv = parseInt(novo.pv, 10) || 10;
                void agir({
                  acao: "incluir",
                  participante: { nome: novo.nome, pv, pv_max: pv, inimigo: true, iniciativa: 0 },
                });
                setNovo({ nome: "", pv: "10", iniciativa: "" });
              }}
            >
              pôr inimigo na ordem
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
