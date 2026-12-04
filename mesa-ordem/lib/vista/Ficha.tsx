"use client";

import { useCallback, useMemo, useState } from "react";
import { Passo } from "../Serie";
import { mandar } from "../http";
import { SeloSalvo, useImagem, useLink, useSalvarDepois } from "../tela";
import {
  ATRIBUTOS,
  CLASSES,
  GRAUS,
  NEX_DA_TRILHA,
  NEX_VALORES,
  acharTrilha,
  PERICIAS,
  derivados,
  dadosDoAtributo,
  grauMaximo,
  marcosAte,
  marcosNovos,
  nomeDeGrau,
  trilhasDaClasse,
  type Classe,
  type FichaBase,
} from "../regras";
import type { Item, Pericia, Poder, Personagem } from "../tipos";

type Props = {
  personagem: Personagem;
  pericias: Pericia[];
  itens: Item[];
  poderes: Poder[];
  mestre: boolean;
  aoMudar?: (p: Personagem) => void;
  aoRecarregar?: () => void;
  /** mestre pode corrigir qualquer coisa; jogador só a própria ficha */
  somenteLeitura?: boolean;
};

export function FichaCompleta({
  personagem: inicial,
  pericias: periciasIniciais,
  itens: itensIniciais,
  poderes: poderesIniciais,
  mestre,
  aoMudar,
  aoRecarregar,
  somenteLeitura,
}: Props) {
  const [p, setP] = useState<Personagem>(inicial);
  const [pericias, setPericias] = useState<Pericia[]>(periciasIniciais);
  const [itens, setItens] = useState<Item[]>(itensIniciais);
  const [poderes, setPoderes] = useState<Poder[]>(poderesIniciais);
  const [erro, setErro] = useState("");
  const [marcosVistos, setMarcosVistos] = useState<string[]>([]);

  const trava = Boolean(somenteLeitura);
  const d = useMemo(() => derivados(p as unknown as FichaBase), [p]);

  /* ---- salvar a ficha ---- */
  const salvar = useCallback(
    async (valor: Personagem) => {
      const corpo: Record<string, unknown> = { id: valor.id };
      for (const campo of [
        "nome",
        "jogador",
        "nex",
        "agilidade",
        "forca",
        "intelecto",
        "presenca",
        "vigor",
        "pv_atual",
        "pe_atual",
        "san_atual",
        "pv_bonus",
        "pe_bonus",
        "san_bonus",
        "defesa_bonus",
        "origem",
        "trilha",
        "trilha_pv",
        "trilha_pe",
        "trilha_san",
        "nota",
        "retrato",
        "marcos",
      ]) {
        corpo[campo] = (valor as unknown as Record<string, unknown>)[campo];
      }
      const r = await mandar<{ personagem: Personagem }>("/api/personagem", "PATCH", corpo);
      if (r.personagem) {
        setP(r.personagem);
        aoMudar?.(r.personagem);
      }
    },
    [aoMudar],
  );

  const { estado, erro: erroSalvar } = useSalvarDepois(p, salvar);

  function mudar<K extends keyof Personagem>(campo: K, valor: Personagem[K]) {
    if (trava) return;
    setP((atual) => {
      const novo = { ...atual, [campo]: valor };
      // subiu o NEX? mostra o que destravou
      if (campo === "nex" && Number(valor) > atual.nex) {
        const novos = marcosNovos(atual.classe, atual.nex, Number(valor));
        if (novos.length) setMarcosVistos(novos.map((m) => `${m.nex}% — ${m.rotulo}`));
      }
      return novo;
    });
  }

  /* ---- vida, esforço, sanidade ---- */
  function gastar(recurso: "pv_atual" | "pe_atual" | "san_atual", delta: number) {
    if (trava) return;
    const max = recurso === "pv_atual" ? d.pvMax : recurso === "pe_atual" ? d.peMax : d.sanMax;
    const atual = (p[recurso] ?? max) as number;
    mudar(recurso, Math.max(0, Math.min(max, atual + delta)));
  }

  /* ---- trilha ---- */
  /**
   * Escolher a trilha já deixa o ajuste dela nos totais. O livro dá coisas
   * diferentes por faixa de NEX, então isso é sugestão: o mestre corrige no
   * campo de ajuste ao lado, e nada é escondido da ficha.
   */
  function aplicarTrilha(nome: string) {
    const t = acharTrilha(nome);
    setP((atual) => ({
      ...atual,
      trilha: nome,
      trilha_pv: t?.bonus?.pv ?? 0,
      trilha_pe: t?.bonus?.pe ?? 0,
      trilha_san: t?.bonus?.san ?? 0,
    }));
  }

  /* ---- perícias ---- */
  const grauMax = grauMaximo(p.nex);
  /* bloqueio = Fortitude + natural + externos. "Natural" é 0 por padrão: é o
     que alguma habilidade/item dá além do treino (o livro chama de bônus). */
  const fortitude = (() => {
    const linha = pericias.find((x) => x.nome === "Fortitude");
    return linha ? GRAUS[Math.min(3, Math.max(0, linha.grau))].bonus : 0;
  })();
  const bloqueio = {
    fortitude,
    natural: Number(p.bloqueio_natural ?? 0) || 0,
    externos: Number(p.bloqueio_bonus ?? 0) || 0,
    total: fortitude + (Number(p.bloqueio_natural ?? 0) || 0) + (Number(p.bloqueio_bonus ?? 0) || 0),
  };
  const listaPericias = useMemo(() => {
    const mapa = new Map(pericias.map((x) => [x.nome, x.grau]));
    return PERICIAS.map((info) => ({ ...info, grau: mapa.get(info.nome) ?? 0 }));
  }, [pericias]);

  async function gravarPericias(novas: Pericia[]) {
    setPericias(novas);
    await mandar("/api/ficha/array", "PUT", {
      tabela: "pericia",
      personagem: p.id,
      linhas: novas,
    });
  }

  function mudarPericia(nome: string, grau: number) {
    if (trava) return;
    const novas = pericias.filter((x) => x.nome !== nome);
    if (grau > 0) novas.push({ personagem_id: p.id, nome, grau });
    void gravarPericias(novas);
  }


  async function rolarPericia(nome: string, grau: number, atributo: string) {
    try {
      const r = await mandar<{ total: number; detalhe: string }>("/api/rolar", "POST", {
        tipo: "pericia",
        personagem: p.id,
        pericia: nome,
        grau,
        atributo,
      });
      setUltimo({ rotulo: nome, total: r.total, detalhe: r.detalhe });
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  const [ultimo, setUltimo] = useState<{ rotulo: string; total: number; detalhe: string } | null>(null);

  /* ---- itens e poderes ---- */
  async function gravarItens(novos: Item[]) {
    setItens(novos);
    await mandar("/api/ficha/array", "PUT", { tabela: "item", personagem: p.id, linhas: novos });
  }
  async function gravarPoderes(novos: Poder[]) {
    setPoderes(novos);
    await mandar("/api/ficha/array", "PUT", { tabela: "poder", personagem: p.id, linhas: novos });
  }

  const [novoItem, setNovoItem] = useState({ tipo: "item", nome: "", detalhe: "" });
  const [novoPoder, setNovoPoder] = useState({ tipo: "poder", nome: "", custo: "", descricao: "" });

  /* ---- retrato ---- */
  const { escolher, enviando } = useImagem();
  const linkRetrato = useLink(p.retrato);

  async function trocarRetrato(arquivo: File) {
    const r = await escolher(arquivo);
    if (r) mudar("retrato", r.caminho);
  }

  const marcos = marcosAte(p.classe, p.nex).slice(-4).reverse();
  const classe = CLASSES[p.classe];

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}
      {erroSalvar ? <div className="aviso erro">{erroSalvar}</div> : null}

      {marcosVistos.length ? (
        <div className="aviso bom">
          <b>NEX {p.nex}% — destravou: </b>
          {marcosVistos.join(" · ")}
          <button className="fantasma pequeno" style={{ float: "right" }} onClick={() => setMarcosVistos([])}>
            ok
          </button>
        </div>
      ) : null}

      {/* cabeçalho */}
      <div className="cartao">
        <div className="ficha-topo">
          {linkRetrato ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="retrato" src={linkRetrato} alt={`retrato de ${p.nome}`} />
          ) : (
            <label className="retrato-vazio" title="pôr retrato">
              {enviando ? "subindo…" : "+ retrato"}
              <input
                type="file"
                accept="image/*"
                hidden
                disabled={trava}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void trocarRetrato(f);
                }}
              />
            </label>
          )}

          <div style={{ flex: 1, minWidth: "12rem" }}>
            <input
              className="nome"
              value={p.nome}
              disabled={trava}
              onChange={(e) => mudar("nome", e.target.value)}
              aria-label="nome do personagem"
            />
            <div className="linha fraco ficha-sub" style={{ fontSize: "0.82rem" }}>
              <span>{classe.nome}</span>
              <span>·</span>
              <span>{p.jogador || "sem jogador"}</span>
              {p.origem ? (
                <>
                  <span>·</span>
                  <span>{p.origem}</span>
                </>
              ) : null}
              <SeloSalvo estado={estado} erro="" />
            </div>
          </div>

          <div className="nex-caixa" style={{ minWidth: "7rem" }}>
            <label htmlFor="nex">NEX</label>
            <select
              id="nex"
              value={p.nex}
              disabled={trava}
              onChange={(e) => mudar("nex", Number(e.target.value))}
            >
              {NEX_VALORES.map((n) => (
                <option key={n} value={n}>
                  {n}%
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* recursos */}
        <div className="pilha">
          {((p.san_atual ?? d.sanMax) <= 0 || (p.pv_atual ?? d.pvMax) <= 0) ? (
            <div className="aviso susto" role="alert">
              {((p.pv_atual ?? d.pvMax) <= 0)
                ? "Você está caído. Fale com o mestre — quem decide o que acontece é ele."
                : "Sua sanidade chegou a zero. O Outro Lado está olhando de volta — chame o mestre."}
            </div>
          ) : null}
          <div className="recurso pv">
            <div className="rotulo">
              <span>Vida</span>
              <span>limite {d.pvMax}</span>
            </div>
            <div className="valor">
              <input
                value={p.pv_atual ?? d.pvMax}
                disabled={trava}
                inputMode="numeric"
                onChange={(e) => {
                  const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
                  mudar("pv_atual", Number.isFinite(n) ? Math.min(d.pvMax, n) : 0);
                }}
                aria-label="pontos de vida atuais"
              />
              <span className="de">/ {d.pvMax}</span>
            </div>
            <div className="barra">
              <i style={{ width: `${Math.min(100, ((p.pv_atual ?? d.pvMax) / d.pvMax) * 100)}%` }} />
            </div>
            <div className="botoes">
              <button disabled={trava} onClick={() => gastar("pv_atual", -1)}>−1</button>
              <button disabled={trava} onClick={() => gastar("pv_atual", -5)}>−5</button>
              <button disabled={trava} onClick={() => gastar("pv_atual", 1)}>+1</button>
              <button disabled={trava} onClick={() => mudar("pv_atual", d.pvMax)}>cheio</button>
            </div>
          </div>

          <div className="recurso pe">
            <div className="rotulo">
              <span>Esforço</span>
              <span>por turno {d.limitePe}</span>
            </div>
            <div className="valor">
              <input
                value={p.pe_atual ?? d.peMax}
                disabled={trava}
                inputMode="numeric"
                onChange={(e) => {
                  const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
                  mudar("pe_atual", Number.isFinite(n) ? Math.min(d.peMax, n) : 0);
                }}
                aria-label="pontos de esforço atuais"
              />
              <span className="de">/ {d.peMax}</span>
            </div>
            <div className="barra">
              <i style={{ width: `${Math.min(100, ((p.pe_atual ?? d.peMax) / Math.max(1, d.peMax)) * 100)}%` }} />
            </div>
            <div className="botoes">
              <button disabled={trava} onClick={() => gastar("pe_atual", -1)}>−1</button>
              <button disabled={trava} onClick={() => gastar("pe_atual", -d.limitePe)}>−{d.limitePe}</button>
              <button disabled={trava} onClick={() => gastar("pe_atual", 1)}>+1</button>
              <button disabled={trava} onClick={() => mudar("pe_atual", d.peMax)}>cheio</button>
            </div>
          </div>

          <div className={`recurso san ${(p.san_atual ?? d.sanMax) <= 0 ? "zerado" : ""}`}>
            <div className="rotulo">
              <span>Sanidade</span>
              <span>limite {d.sanMax}</span>
            </div>
            <div className="valor">
              <input
                value={p.san_atual ?? d.sanMax}
                disabled={trava}
                inputMode="numeric"
                onChange={(e) => {
                  const n = parseInt(e.target.value.replace(/\D/g, ""), 10);
                  mudar("san_atual", Number.isFinite(n) ? Math.min(d.sanMax, n) : 0);
                }}
                aria-label="sanidade atual"
              />
              <span className="de">/ {d.sanMax}</span>
            </div>
            <div className="barra">
              <i style={{ width: `${Math.min(100, ((p.san_atual ?? d.sanMax) / Math.max(1, d.sanMax)) * 100)}%` }} />
            </div>
            <div className="botoes">
              <button disabled={trava} onClick={() => gastar("san_atual", -1)}>−1</button>
              <button disabled={trava} onClick={() => gastar("san_atual", -5)}>−5</button>
              <button disabled={trava} onClick={() => gastar("san_atual", 1)}>+1</button>
              <button disabled={trava} onClick={() => mudar("san_atual", d.sanMax)}>cheio</button>
            </div>
          </div>

          <div className="recurso def">
            <div className="rotulo">
              <span>Defesa</span>
              <span>10 + AGI</span>
            </div>
            <div className="valor">
              <span style={{ fontSize: "1.7rem", fontWeight: 750, lineHeight: 1.15 }}>{d.defesa}</span>
            </div>
            <div className="fraco" style={{ fontSize: "0.74rem" }}>
              bônus de proteção
            </div>
            <input
              value={p.defesa_bonus}
              disabled={trava}
              inputMode="numeric"
              style={{ width: "4rem", marginTop: "0.2rem", padding: "0.15rem 0.35rem" }}
              onChange={(e) => mudar("defesa_bonus", parseInt(e.target.value, 10) || 0)}
              aria-label="bônus de defesa"
            />

            <div className="bloqueio-numero">
              <div className="linha entre" style={{ alignItems: "baseline" }}>
                <span className="minusculo">bloqueio</span>
                <span className="total">{bloqueio.total}</span>
              </div>
              <div className="fracao">
                <span>+ Fortitude</span>
                <b>{bloqueio.fortitude}</b>
              </div>
              <div className="fracao">
                <span>natural</span>
                <b>{bloqueio.natural}</b>
              </div>
              <div className="fracao">
                <span>externos</span>
                <b>{bloqueio.externos}</b>
              </div>
              <div className="fracao">
                <label htmlFor="bloq-ext">+ bônus externos</label>
                <input
                  id="bloq-ext"
                  value={p.bloqueio_bonus ?? 0}
                  disabled={trava}
                  inputMode="numeric"
                  aria-label="bônus externos de bloqueio"
                  onChange={(e) => mudar("bloqueio_bonus", parseInt(e.target.value, 10) || 0)}
                />
              </div>
              <div className="fracao">
                <label htmlFor="bloq-nat">+ bloqueio natural</label>
                <input
                  id="bloq-nat"
                  value={p.bloqueio_natural ?? 0}
                  disabled={trava}
                  inputMode="numeric"
                  aria-label="bloqueio natural"
                  onChange={(e) => mudar("bloqueio_natural", parseInt(e.target.value, 10) || 0)}
                />
              </div>
              <p className="fraco" style={{ fontSize: "0.68rem", marginTop: "0.2rem" }}>
                {bloqueio.fortitude > 0
                  ? "quando você bloqueia, o dano cai por esse número"
                  : "sem treino em Fortitude o bloqueio é 0: só defesa pura"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* atributos */}
      <div className="cartao" style={{ marginTop: "0.7rem" }}>
        <div className="cartao-titulo">
          <h2>Atributos</h2>
          <span className="fraco" style={{ fontSize: "0.78rem" }}>
            cada ponto = um d20 no teste
          </span>
        </div>
        <div className="atributos">
          {ATRIBUTOS.map((a) => {
            const valor = p[a.chave] as number;
            const { dados, melhor } = dadosDoAtributo(valor);
            return (
              <div className="atributo" key={a.chave} title={a.faz}>
                <div className="sigla">{a.curto}</div>
                <div className="num">{valor}</div>
                <div className="dados">
                  {dados}d20 {melhor ? "maior" : "menor"}
                </div>
                {trava ? null : (
                  <Passo
                    valor={valor}
                    de={0}
                    ate={10}
                    rotulo={a.nome}
                    mudar={(n) => mudar(a.chave, n)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grade grade-2" style={{ marginTop: "0.7rem" }}>
        {/* perícias */}
        <div className="cartao">
          <div className="cartao-titulo">
            <h2>Perícias</h2>
            <span className="fraco" style={{ fontSize: "0.78rem" }}>
              grau até {nomeDeGrau(grauMax)}
            </span>
          </div>

          {ultimo ? (
            <div className="resultado-dado" style={{ marginBottom: "0.5rem", padding: "0.45rem 0.6rem" }}>
              <span className="total" style={{ fontSize: "1.5rem" }}>{ultimo.total}</span>
              <span className="detalhe">
                <b>{ultimo.rotulo}</b> · {ultimo.detalhe}
              </span>
            </div>
          ) : null}

          <div>
            {listaPericias.map((x) => {
              const { dados, melhor } = dadosDoAtributo(p[x.atributo] as number);
              return (
                <div className="teste-linha" key={x.nome}>
                  <span className="pericia">
                    {x.nome}
                    {x.somenteTreinada ? <span className="fraco" style={{ fontSize: "0.68rem" }}> · só treinado</span> : null}
                  </span>
                  <span className="contagem">
                    {dados}d20 {melhor ? "" : "(pior)"} {x.grau ? `+${GRAUS[x.grau].bonus}` : ""}
                  </span>
                  <select
                    value={x.grau}
                    disabled={trava}
                    aria-label={`grau em ${x.nome}`}
                    style={{ width: "auto", fontSize: "0.76rem", padding: "0.12rem 0.25rem" }}
                    onChange={(e) => mudarPericia(x.nome, parseInt(e.target.value, 10))}
                  >
                    {GRAUS.map((g) => (
                      <option key={g.valor} value={g.valor} disabled={g.valor > grauMax}>
                        {g.nome}
                      </option>
                    ))}
                  </select>
                  <button
                    className="pequeno"
                    disabled={Boolean(x.somenteTreinada) && x.grau === 0}
                    onClick={() => void rolarPericia(x.nome, x.grau, x.atributo)}
                    title={
                      x.somenteTreinada && x.grau === 0
                        ? `${x.nome} só pode ser tentada por quem tem treino — o livro não permite tentar sem`
                        : `rolar ${x.nome}`
                    }
                  >
                    {x.somenteTreinada && x.grau === 0 ? "sem treino" : "rolar"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          {/* inventário */}
          <div className="cartao">
            <div className="cartao-titulo">
              <h2>Inventário</h2>
              <span className="fraco" style={{ fontSize: "0.78rem" }}>{itens.length} itens</span>
            </div>

            <div className="lista">
              {itens.map((item, i) => (
                <div className="item-lista" key={item.id ?? i}>
                  <div className="nome">
                    <b>{item.nome}</b>
                    {item.detalhe ? <span>{item.detalhe}</span> : null}
                  </div>
                  <span className="etiqueta">
                    {item.tipo === "arma" ? "arma" : item.tipo === "protecao" ? "proteção" : "item"}
                  </span>
                  {trava ? null : (
                    <button
                      className="fantasma pequeno"
                      title="tirar"
                      onClick={() => void gravarItens(itens.filter((_, j) => j !== i))}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              {itens.length === 0 ? <div className="vazio">mochila vazia</div> : null}
            </div>

            {trava ? null : (
              <div style={{ marginTop: "0.5rem" }}>
                <div className="linha">
                  <select
                    value={novoItem.tipo}
                    onChange={(e) => setNovoItem({ ...novoItem, tipo: e.target.value })}
                    style={{ width: "6.5rem" }}
                    aria-label="tipo do item"
                  >
                    <option value="arma">arma</option>
                    <option value="protecao">proteção</option>
                    <option value="item">item</option>
                  </select>
                  <input
                    placeholder="nome do item"
                    value={novoItem.nome}
                    onChange={(e) => setNovoItem({ ...novoItem, nome: e.target.value })}
                    style={{ flex: 1 }}
                  />
                </div>
                <div className="linha" style={{ marginTop: "0.3rem" }}>
                  <input
                    placeholder="detalhe (dano, defesa, munição…)"
                    value={novoItem.detalhe}
                    onChange={(e) => setNovoItem({ ...novoItem, detalhe: e.target.value })}
                    style={{ flex: 1 }}
                  />
                  <button
                    className="pequeno"
                    disabled={!novoItem.nome.trim()}
                    onClick={() => {
                      void gravarItens([
                        ...itens,
                        {
                          ...(novoItem as Item),
                          id: `novo-${Date.now()}`,
                          personagem_id: p.id,
                          qtd: 1,
                          ordem: itens.length,
                        },
                      ]);
                      setNovoItem({ tipo: "item", nome: "", detalhe: "" });
                    }}
                  >
                    pôr
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* poderes e rituais */}
          <div className="cartao" style={{ marginTop: "0.7rem" }}>
            <div className="cartao-titulo">
              <h2>Poderes e rituais</h2>
              <span className="fraco" style={{ fontSize: "0.78rem" }}>{poderes.length}</span>
            </div>

            <div className="lista">
              {poderes.map((poder, i) => (
                <div className="item-lista" key={poder.id ?? i}>
                  <div className="nome">
                    <b>
                      {poder.nome}
                      {poder.circulo ? <span className="etiqueta azul" style={{ marginLeft: "0.35rem" }}>{poder.circulo}º círculo</span> : null}
                    </b>
                    <span>
                      {poder.custo ? `${poder.custo} · ` : ""}
                      {poder.descricao}
                    </span>
                  </div>
                  <span className="etiqueta">{poder.tipo === "ritual" ? "ritual" : "poder"}</span>
                  {trava ? null : (
                    <button
                      className="fantasma pequeno"
                      title="tirar"
                      onClick={() => void gravarPoderes(poderes.filter((_, j) => j !== i))}
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
              {poderes.length === 0 ? <div className="vazio">nada aprendido ainda</div> : null}
            </div>

            {trava ? null : (
              <div style={{ marginTop: "0.5rem" }}>
                <div className="linha">
                  <select
                    value={novoPoder.tipo}
                    onChange={(e) => setNovoPoder({ ...novoPoder, tipo: e.target.value })}
                    style={{ width: "6.5rem" }}
                    aria-label="tipo"
                  >
                    <option value="poder">poder</option>
                    <option value="ritual">ritual</option>
                  </select>
                  <input
                    placeholder="nome"
                    value={novoPoder.nome}
                    onChange={(e) => setNovoPoder({ ...novoPoder, nome: e.target.value })}
                    style={{ flex: 1 }}
                  />
                  <input
                    placeholder="custo"
                    value={novoPoder.custo}
                    onChange={(e) => setNovoPoder({ ...novoPoder, custo: e.target.value })}
                    style={{ width: "5rem" }}
                  />
                </div>
                <div className="linha" style={{ marginTop: "0.3rem" }}>
                  <input
                    placeholder="o que faz, em uma linha"
                    value={novoPoder.descricao}
                    onChange={(e) => setNovoPoder({ ...novoPoder, descricao: e.target.value })}
                    style={{ flex: 1 }}
                  />
                  <button
                    className="pequeno"
                    disabled={!novoPoder.nome.trim()}
                    onClick={() => {
                      void gravarPoderes([
                        ...poderes,
                        {
                          ...(novoPoder as Poder),
                          id: `novo-${Date.now()}`,
                          personagem_id: p.id,
                          circulo: null,
                          ordem: poderes.length,
                        },
                      ]);
                      setNovoPoder({ tipo: "poder", nome: "", custo: "", descricao: "" });
                    }}
                  >
                    pôr
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* o que o NEX destrava + anotações */}
      <div className="grade grade-2" style={{ marginTop: "0.7rem" }}>
        <div className="cartao">
          <div className="cartao-titulo">
            <h2>O que o NEX já destravou</h2>
            <span className="fraco" style={{ fontSize: "0.78rem" }}>{classe.nome}</span>
          </div>
          <div className="lista">
            {marcos.map((m) => {
              const escrito = (p.marcos ?? {})[String(m.nex)] ?? "";
              const temRic = m.rotulo.includes("Poder de") || !m.nota;
              return (
                <div className="item-lista" key={m.nex} style={{ alignItems: "flex-start" }}>
                  <span className="etiqueta amarelo">{m.nex}%</span>
                  <div className="nome" style={{ flex: 1 }}>
                    <b>{m.rotulo}</b>
                    {m.nota ? <span>{m.nota}</span> : null}
                    {temRic ? (
                      <input
                        value={escrito}
                        disabled={trava}
                        placeholder={
                          m.rotulo.includes("Poder de")
                            ? "qual poder você escolheu?"
                            : "o que você escolheu ou ganhou aqui"
                        }
                        aria-label={`anotação do marco de ${m.nex}%`}
                        onChange={(e) =>
                          mudar("marcos", { ...(p.marcos ?? {}), [String(m.nex)]: e.target.value })
                        }
                        style={{ marginTop: "0.25rem", fontSize: "0.82rem" }}
                      />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {p.nex < NEX_DA_TRILHA ? null : (
            <p className="fraco" style={{ fontSize: "0.76rem", marginTop: "0.4rem" }}>
              Marco em aberto é o que você escolhe: poder, aumento de atributo, grau. Escreva a
              escolha na linha — fica na ficha e o mestre vê.
            </p>
          )}
          <p className="fraco" style={{ fontSize: "0.78rem", marginTop: "0.5rem" }}>
            Perícias que você treina nesta classe: {classe.pericias}. Em NEX 35% e 70% o grau sobe.
          </p>
        </div>

        <div className="cartao">
          <div className="cartao-titulo">
            <h2>Anotações</h2>
            {mestre ? <span className="etiqueta">só o mestre e você</span> : null}
          </div>
          <div className="campo">
            <label htmlFor="origem">Origem</label>
            <input id="origem" value={p.origem} disabled={trava} onChange={(e) => mudar("origem", e.target.value)} />
          </div>
          <div className="campo">
            <label htmlFor="trilha">Trilha</label>
            {p.nex < NEX_DA_TRILHA ? (
              <>
                <select id="trilha" value="" disabled aria-label="trilha (a partir do NEX 10%)">
                  <option value="">escolhida no NEX {NEX_DA_TRILHA}%</option>
                </select>
                <span className="fraco" style={{ fontSize: "0.78rem" }}>
                  A trilha abre no NEX {NEX_DA_TRILHA}%. Hoje você está em {p.nex}%.
                </span>
              </>
            ) : (
              <>
                <select
                  id="trilha"
                  value={p.trilha}
                  disabled={trava}
                  onChange={(e) => aplicarTrilha(e.target.value)}
                >
                  <option value="">escolher a trilha…</option>
                  {trilhasDaClasse(p.classe).map((t) => (
                    <option key={t.nome} value={t.nome}>
                      {t.nome}
                    </option>
                  ))}
                  {p.trilha && !acharTrilha(p.trilha) ? (
                    <option value={p.trilha}>{p.trilha} (escrita à mão)</option>
                  ) : null}
                </select>
                {(() => {
                  const t = acharTrilha(p.trilha);
                  if (t) {
                    return (
                      <span className="fraco" style={{ fontSize: "0.78rem" }}>
                        {t.resumo}
                      </span>
                    );
                  }
                  return (
                    <span className="fraco" style={{ fontSize: "0.78rem" }}>
                      A trilha muda PV, PE ou SAN conforme o livro: escolha e ajuste nos campos
                      de efeito aqui logo abaixo.
                    </span>
                  );
                })()}
              </>
            )}
          </div>
          {p.trilha ? (
            <div className="campo">
              <label>Efeito da trilha no total (o livro muda por faixa de NEX)</label>
              <div className="grade grade-3">
                <div className="campo">
                  <label htmlFor="trilha-pv">PV</label>
                  <input
                    id="trilha-pv"
                    value={p.trilha_pv ?? 0}
                    disabled={trava}
                    inputMode="numeric"
                    onChange={(e) => mudar("trilha_pv", parseInt(e.target.value, 10) || 0)}
                  />
                </div>
                <div className="campo">
                  <label htmlFor="trilha-pe">PE</label>
                  <input
                    id="trilha-pe"
                    value={p.trilha_pe ?? 0}
                    disabled={trava}
                    inputMode="numeric"
                    onChange={(e) => mudar("trilha_pe", parseInt(e.target.value, 10) || 0)}
                  />
                </div>
                <div className="campo">
                  <label htmlFor="trilha-san">SAN</label>
                  <input
                    id="trilha-san"
                    value={p.trilha_san ?? 0}
                    disabled={trava}
                    inputMode="numeric"
                    onChange={(e) => mudar("trilha_san", parseInt(e.target.value, 10) || 0)}
                  />
                </div>
              </div>
            </div>
          ) : null}

          <div className="campo">
            <label htmlFor="nota">História e lembretes</label>
            <textarea
              id="nota"
              value={p.nota}
              disabled={trava}
              rows={3}
              onChange={(e) => mudar("nota", e.target.value)}
            />
          </div>

          <div style={{ borderTop: "1px solid var(--linha)", paddingTop: "0.55rem", marginTop: "0.2rem" }}>
            <div className="minusculo" style={{ marginBottom: "0.35rem" }}>
              bônus extras de PV, PE e SAN (item, poder, ritual)
            </div>
            <div className="grade grade-3">
              <div className="campo">
                <label>PV extra</label>
                <input
                  value={p.pv_bonus}
                  disabled={trava}
                  inputMode="numeric"
                  onChange={(e) => mudar("pv_bonus", parseInt(e.target.value, 10) || 0)}
                />
              </div>
              <div className="campo">
                <label>PE extra</label>
                <input
                  value={p.pe_bonus}
                  disabled={trava}
                  inputMode="numeric"
                  onChange={(e) => mudar("pe_bonus", parseInt(e.target.value, 10) || 0)}
                />
              </div>
              <div className="campo">
                <label>SAN extra</label>
                <input
                  value={p.san_bonus}
                  disabled={trava}
                  inputMode="numeric"
                  onChange={(e) => mudar("san_bonus", parseInt(e.target.value, 10) || 0)}
                />
              </div>
            </div>
            <p className="fraco" style={{ fontSize: "0.76rem", marginTop: "0.35rem" }}>
              Soma direto no total da ficha: o limite de vida, esforço e sanidade muda na hora.
            </p>
          </div>
        </div>
      </div>

      {aoRecarregar ? (
        <div className="linha" style={{ marginTop: "0.7rem" }}>
          <button className="pequeno" onClick={aoRecarregar}>
            recarregar a ficha
          </button>
        </div>
      ) : null}
    </div>
  );
}

