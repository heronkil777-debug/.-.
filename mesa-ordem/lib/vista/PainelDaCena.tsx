"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { mandar } from "../http";
import type { Personagem } from "../tipos";

type Recurso = "pv" | "pe" | "san";

const RECURSO: Record<Recurso, { campo: keyof Personagem; max: (d: Derivados) => number; nome: string }> = {
  pv: { campo: "pv_atual", max: (d) => d.pvMax, nome: "PV" },
  pe: { campo: "pe_atual", max: (d) => d.peMax, nome: "PE" },
  san: { campo: "san_atual", max: (d) => d.sanMax, nome: "SAN" },
};

type Derivados = { pvMax: number; peMax: number; sanMax: number };

type Props = {
  fichas: (Personagem & { derivados: Derivados })[];
};

/**
 * Ajuste rápido de vida, esforço e sanidade no meio da cena.
 *
 * É o mesmo caminho que a ficha do jogador usa (/api/personagem), então o
 * número que o mestre tira aqui aparece na ficha dele no instante seguinte.
 * Cada linha tem −5 e −1 (o que mais acontece: dano e perda de sanidade) e +1
 * para desfazer um clique errado.
 */
export function PainelDaCena({ fichas }: Props) {
  const router = useRouter();
  const [estado, setEstado] = useState(fichas);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState<string>("");
  const [, iniciar] = useTransition();

  // o valor mais novo de cada recurso, na hora: sem isso, dois toques rápidos
  // em −5 partiam do mesmo número e um dos toques sumia (o mestre via −5 só)
  const ultimo = useRef<Record<string, number>>({});

  // quando a página recarrega com dados novos, a tela acompanha
  useEffect(() => {
    setEstado(fichas);
    ultimo.current = {};
  }, [fichas]);

  const valorDe = (ficha: Props["fichas"][number], recurso: Recurso) => {
    const cfg = RECURSO[recurso];
    const max = cfg.max(ficha.derivados);
    const guardado = ultimo.current[`${ficha.id}:${recurso}`];
    const naTela = (
      estado.find((x) => x.id === ficha.id) ?? ficha
    )[cfg.campo] as number | null;
    return Math.min(max, Math.max(0, guardado ?? naTela ?? max));
  };

  async function ajustar(ficha: Props["fichas"][number], recurso: Recurso, delta: number) {
    const cfg = RECURSO[recurso];
    const max = cfg.max(ficha.derivados);
    const atual = valorDe(ficha, recurso);
    const novo = Math.max(0, Math.min(max, atual + delta));
    if (novo === atual) return;
    ultimo.current[`${ficha.id}:${recurso}`] = novo;

    setErro("");
    setSalvando(`${ficha.id}:${recurso}`);

    // otimista: o dedo do mestre não espera a rede
    setEstado((atualLista) =>
      atualLista.map((x) => (x.id === ficha.id ? { ...x, [cfg.campo]: novo } : x)),
    );

    try {
      await mandar("/api/personagem", "PATCH", { id: ficha.id, [cfg.campo]: novo });
      iniciar(() => router.refresh());
    } catch (e) {
      setErro(`${ficha.nome}: ${(e as Error).message}`);
      delete ultimo.current[`${ficha.id}:${recurso}`];
      setEstado((atualLista) =>
        atualLista.map((x) => (x.id === ficha.id ? { ...x, [cfg.campo]: atual } : x)),
      );
    } finally {
      setSalvando("");
    }
  }

  if (!estado.length) {
    return <div className="vazio">Nenhuma ficha na mesa ainda.</div>;
  }

  /* quem está no limite: é isso que o mestre precisa ver de longe no meio da cena */
  const emSusto = estado
    .map((f) => {
      const d = f.derivados;
      const san = (f.san_atual as number | null) ?? d.sanMax;
      const pv = (f.pv_atual as number | null) ?? d.pvMax;
      return { id: f.id, nome: f.nome, san, pv, caido: pv <= 0 };
    })
    .filter((x) => x.san <= 0 || x.caido);

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}

      {emSusto.length ? (
        <div className="aviso susto" role="alert">
          <b>No limite:</b>{" "}
          {emSusto
            .map((x) => `${x.nome}${x.san <= 0 ? " — sanidade 0" : ""}${x.caido ? " — caído" : ""}`)
            .join(" · ")}
          <p style={{ fontSize: "0.82rem", marginTop: "0.2rem" }}>
            A tela não trava nada: quem decide o que acontece é você.
          </p>
        </div>
      ) : null}

      <div className="lista">
        {estado.map((ficha) => {
          const d = ficha.derivados;
          const recursos: { chave: Recurso; valor: number; max: number }[] = [
            { chave: "pv", valor: valorDe(ficha, "pv"), max: d.pvMax },
            { chave: "pe", valor: valorDe(ficha, "pe"), max: d.peMax },
            { chave: "san", valor: valorDe(ficha, "san"), max: d.sanMax },
          ];

          return (
            <div key={ficha.id} className="cena-ficha">
              <div className="cena-nome">
                <b>{ficha.nome}</b>
                <span>
                  {ficha.jogador || "sem jogador"} · {ficha.classe}
                </span>
              </div>

              <div className="cena-recursos">
                {recursos.map((r) => {
                  const cfg = RECURSO[r.chave];
                  const pct = Math.min(100, (r.valor / Math.max(1, r.max)) * 100);
                  const baixo = r.chave === "pv" ? pct < 30 : pct < 25;
                  return (
                    <div className="cena-recurso" key={r.chave}>
                      <div className="cena-topo">
                        <span className="cena-rotulo">{cfg.nome}</span>
                        <span className="cena-valor" aria-live="polite">
                          <b>{r.valor}</b>
                          <i>/ {r.max}</i>
                        </span>
                      </div>
                      <div className="barra">
                        <i
                          style={{
                            display: "block",
                            height: 5,
                            borderRadius: 3,
                            background: baixo ? "var(--amarelo)" : "var(--verde)",
                            width: `${pct}%`,
                            transition: "width 150ms ease-out",
                          }}
                        />
                      </div>
                      <div className="cena-botoes">
                        <button
                          className="pequeno"
                          aria-label={`tirar 5 de ${cfg.nome} de ${ficha.nome}`}
                          disabled={salvando === `${ficha.id}:${r.chave}`}
                          onClick={() => void ajustar(ficha, r.chave, -5)}
                        >
                          −5
                        </button>
                        <button
                          className="pequeno"
                          aria-label={`tirar 1 de ${cfg.nome} de ${ficha.nome}`}
                          disabled={salvando === `${ficha.id}:${r.chave}`}
                          onClick={() => void ajustar(ficha, r.chave, -1)}
                        >
                          −1
                        </button>
                        <button
                          className="pequeno"
                          aria-label={`devolver 1 de ${cfg.nome} de ${ficha.nome}`}
                          disabled={salvando === `${ficha.id}:${r.chave}`}
                          onClick={() => void ajustar(ficha, r.chave, 1)}
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <p className="fraco" style={{ fontSize: "0.78rem", marginTop: "0.55rem" }}>
        Tudo aqui vai direto para a ficha do jogador — ele vê o número mudar na hora, sem você
        abrir a ficha dele. Sanidade zerada acende o aviso vermelho no painel e na ficha dele,
        mas não trava nada: é aviso, não sentença.
      </p>
    </div>
  );
}
