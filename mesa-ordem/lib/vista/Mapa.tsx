"use client";

import { useMemo, useRef, useState } from "react";
import { mandar } from "../http";
import type { Mapa as MapaTipo } from "../tipos";
import { useImagem, useLink } from "../tela";

type Ponto = { x: number; y: number };

/**
 * Mapa pronto que o mestre desenhou: grid e régua por cima da imagem.
 *
 * `papel="jogador"` é o mesmo desenho em modo só leitura: o grupo vê o mapa que
 * o mestre abriu (e o grid), mas não mede, não troca de mapa e não apaga nada.
 */
export function Mapas({
  mapas,
  papel = "mestre",
  noAr = null,
}: {
  mapas: MapaTipo[];
  papel?: "mestre" | "jogador";
  /** qual mapa está na tela dos jogadores agora */
  noAr?: string | null;
}) {
  const [lista, setLista] = useState(mapas);
  const [publicado, setPublicado] = useState<string | null>(noAr);
  const [erroPublicar, setErroPublicar] = useState("");
  const [atual, setAtual] = useState<MapaTipo | null>(
    mapas.find((m) => m.id === noAr) ?? mapas[0] ?? null,
  );
  const [erro, setErro] = useState("");
  const [novo, setNovo] = useState(false);
  const [nome, setNome] = useState("");
  const [imagem, setImagem] = useState("");
  const [colunas, setColunas] = useState("20");
  const [linhas, setLinhas] = useState("20");
  const [metros, setMetros] = useState("1.5");
  const { escolher, enviando } = useImagem();

  async function criar() {
    setErro("");
    try {
      const r = await mandar<{ linha: MapaTipo }>("/api/cofre", "POST", {
        tabela: "mapa",
        dados: {
          nome: nome || "Mapa",
          imagem,
          colunas: Number(colunas) || 20,
          linhas: Number(linhas) || 20,
          metros: Number(metros) || 1.5,
        },
      });
      setLista((a) => [...a, r.linha]);
      setAtual(r.linha);
      setNovo(false);
      setNome("");
      setImagem("");
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  /** solta este mapa na tela do grupo (ou recolhe de volta, se já estiver no ar) */
  async function publicar(m: MapaTipo) {
    setErroPublicar("");
    const soltar = publicado !== m.id;
    try {
      await mandar("/api/mapa-atual", "POST", { mapa_id: soltar ? m.id : null });
      setPublicado(soltar ? m.id : null);
    } catch (e) {
      setErroPublicar((e as Error).message);
    }
  }

  async function apagar(m: MapaTipo) {
    try {
      // se este era o mapa no ar, tira da tela do grupo antes de apagar
      if (publicado === m.id) await mandar("/api/mapa-atual", "POST", { mapa_id: null });
      await mandar(`/api/cofre?tabela=mapa&id=${m.id}`, "DELETE");
      setPublicado((p) => (p === m.id ? null : p));
      const resto = lista.filter((x) => x.id !== m.id);
      setLista(resto);
      setAtual(resto[0] ?? null);
    } catch (e) {
      setErro((e as Error).message);
    }
  }

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}
      {erroPublicar ? <div className="aviso erro">{erroPublicar}</div> : null}

      <div className="entre linha" style={{ marginBottom: "0.7rem" }}>
        <div className="linha" style={{ gap: "0.35rem" }}>
          {lista.map((m) => (
            <button
              key={m.id}
              className={atual?.id === m.id ? "principal pequeno" : "pequeno"}
              onClick={() => setAtual(m)}
            >
              {m.nome}
            </button>
          ))}
        </div>
        {papel === "mestre" ? (
          <button className="principal" onClick={() => setNovo((v) => !v)}>
            {novo ? "fechar" : "+ mapa"}
          </button>
        ) : (
          <span className="fraco" style={{ fontSize: "0.8rem" }}>
            o mapa que o mestre abriu
          </span>
        )}
      </div>

      {novo && papel === "mestre" ? (
        <div className="cartao" style={{ marginBottom: "0.7rem", borderColor: "var(--tinta)" }}>
          <div className="grade grade-3">
            <div className="campo">
              <label>Nome</label>
              <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Mansão Holloway — térreo" />
            </div>
            <div className="campo">
              <label>Colunas do grid</label>
              <input value={colunas} inputMode="numeric" onChange={(e) => setColunas(e.target.value)} />
            </div>
            <div className="campo">
              <label>Linhas do grid</label>
              <input value={linhas} inputMode="numeric" onChange={(e) => setLinhas(e.target.value)} />
            </div>
            <div className="campo">
              <label>Metros por quadrado</label>
              <input value={metros} inputMode="decimal" onChange={(e) => setMetros(e.target.value)} />
            </div>
            <div className="campo">
              <label>Imagem do mapa</label>
              <div className="linha">
                <label className="botao pequeno" style={{ marginBottom: 0 }}>
                  {enviando ? "subindo…" : imagem ? "trocar" : "escolher arquivo"}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const up = await escolher(f);
                      if (up) setImagem(up.caminho);
                    }}
                  />
                </label>
                {imagem ? <span className="etiqueta verde">pronta</span> : null}
              </div>
            </div>
          </div>
          <button className="principal" onClick={criar} disabled={!imagem}>
            guardar mapa
          </button>
        </div>
      ) : null}

      {atual && papel === "mestre" ? (
        <div className="publicar-mapa">
          {publicado === atual.id ? (
            <>
              <span className="etiqueta verde">no ar para o grupo</span>
              <span className="fraco" style={{ fontSize: "0.82rem" }}>
                todo mundo com a aba <b>Mapa</b> aberta está vendo este desenho agora.
              </span>
              <button className="pequeno" onClick={() => void publicar(atual)}>
                recolher da tela do grupo
              </button>
            </>
          ) : (
            <>
              <span className="etiqueta">só para você</span>
              <span className="fraco" style={{ fontSize: "0.82rem" }}>
                o grupo só vê o mapa que você soltar.
              </span>
              <button className="principal pequeno" onClick={() => void publicar(atual)}>
                mostrar este mapa para o grupo
              </button>
            </>
          )}
        </div>
      ) : null}

      {atual ? (
        <Tela mapa={atual} papel={papel} aoApagar={() => void apagar(atual)} />
      ) : (
        <div className="vazio">
          {papel === "mestre"
            ? "Nenhum mapa. Suba o desenho que você já fez: eu ponho grid por cima e uma régua para medir a distância sem discussão."
            : "O mestre ainda não abriu nenhum mapa. Quando ele abrir, o desenho aparece aqui sozinho — é só olhar."}
        </div>
      )}
    </div>
  );
}

function Tela({ mapa, aoApagar, papel }: { mapa: MapaTipo; aoApagar: () => void; papel: "mestre" | "jogador" }) {
  const link = useLink(mapa.imagem);
  const areaRef = useRef<HTMLDivElement>(null);
  const [pontos, setPontos] = useState<Ponto[]>([]);
  const [mostrarGrid, setMostrarGrid] = useState(true);
  const soOlhar = papel !== "mestre";

  const colunas = Math.max(2, mapa.colunas);
  const linhas = Math.max(2, mapa.linhas);
  const metros = mapa.metros || 1.5;

  /* cada quadrado do grid, medido em porcentagem da imagem */
  const grade = useMemo(() => {
    const verticais = Array.from({ length: colunas - 1 }, (_, i) => ((i + 1) / colunas) * 100);
    const horizontais = Array.from({ length: linhas - 1 }, (_, i) => ((i + 1) / linhas) * 100);
    return { verticais, horizontais };
  }, [colunas, linhas]);

  function clicar(e: React.MouseEvent<HTMLDivElement>) {
    const caixa = areaRef.current?.getBoundingClientRect();
    if (!caixa) return;
    const x = ((e.clientX - caixa.left) / caixa.width) * 100;
    const y = ((e.clientY - caixa.top) / caixa.height) * 100;
    setPontos((atual) => (atual.length >= 2 ? [{ x, y }] : [...atual, { x, y }]));
  }

  const medida = useMemo(() => {
    if (pontos.length < 2) return null;
    const [a, b] = pontos;
    const dx = ((b.x - a.x) / 100) * colunas;
    const dy = ((b.y - a.y) / 100) * linhas;
    const quadrados = Math.sqrt(dx * dx + dy * dy);
    const metrosTotais = quadrados * metros;
    const angulo = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    const comprimento = Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
    return { quadrados, metrosTotais, angulo, comprimento, a, b };
  }, [pontos, colunas, linhas, metros]);

  return (
    <div className="cartao">
      <div className="entre linha" style={{ marginBottom: "0.5rem" }}>
        <div className="linha" style={{ gap: "0.35rem" }}>
          <button className="pequeno" onClick={() => setMostrarGrid((v) => !v)}>
            {mostrarGrid ? "esconder grid" : "mostrar grid"}
          </button>
          {soOlhar ? null : (
            <button className="pequeno" onClick={() => setPontos([])} disabled={!pontos.length}>
              limpar régua
            </button>
          )}
        </div>
        {soOlhar ? null : (
          <button className="perigo pequeno" onClick={aoApagar}>
            apagar mapa
          </button>
        )}
      </div>

      <p className="fraco" style={{ fontSize: "0.82rem", marginBottom: "0.5rem" }}>
        {soOlhar
          ? `O grid tem ${colunas}×${linhas} quadrados de ${metros} m — cada quadrado vale ${metros} metro${metros === 1 ? "" : "s"} na mesa.`
          : `Clique em dois pontos para medir. O grid tem ${colunas}×${linhas} quadrados de ${metros} m.`}
      </p>

      {link ? (
        <div className="mapa-caixa">
        <div className="mapa-area" ref={areaRef} onClick={soOlhar ? undefined : clicar}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={link} alt={mapa.nome} draggable={false} />

          {mostrarGrid ? (
            <div className="mapa-grid">
              {grade.verticais.map((x) => (
                <div className="col" key={`v${x}`} style={{ left: `${x}%` }} />
              ))}
              {grade.horizontais.map((y) => (
                <div className="lin" key={`h${y}`} style={{ top: `${y}%` }} />
              ))}
            </div>
          ) : null}

          {soOlhar ? null : pontos.map((p, i) => (
            <div
              key={i}
              className="medida ponto"
              style={{ left: `calc(${p.x}% - 4px)`, top: `calc(${p.y}% - 4px)` }}
            />
          ))}

          {medida && !soOlhar ? (
            <div
              className="medida"
              style={{
                left: `${medida.a.x}%`,
                top: `${medida.a.y}%`,
                width: `${medida.comprimento}%`,
                transform: `rotate(${medida.angulo}deg)`,
              }}
            />
          ) : null}
        </div>
        {/* a medida também aparece fora da imagem: no celular o rótulo em cima
            da linha ficava por cima do próprio mapa */}
        <div className="mapa-medida">
          {soOlhar ? (
            <span className="fraco" style={{ fontSize: "0.8rem" }}>
              só olhar — quem mede é o mestre
            </span>
          ) : medida ? (
            <>
              <span className="etiqueta azul">{medida.metrosTotais.toFixed(1)} metros</span>
              <span className="etiqueta">{medida.quadrados.toFixed(1)} quadrados</span>
              <span className="etiqueta amarelo">{Math.max(1, Math.ceil(medida.metrosTotais / 9))} rodada(s) a pé</span>
            </>
          ) : (
            <span className="fraco" style={{ fontSize: "0.8rem" }}>
              dois toques no mapa para medir
            </span>
          )}
        </div>
        </div>
      ) : (
        <div className="vazio">imagem do mapa não carregou</div>
      )}

    </div>
  );
}
