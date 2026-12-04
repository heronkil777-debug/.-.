"use client";

import { useEffect, useState, useTransition } from "react";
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

  // quando a página recarrega com dados novos, a tela acompanha
  useEffect(() => setEstado(fichas), [fichas]);

  async function ajustar(ficha: Props["fichas"][number], recurso: Recurso, delta: number) {
    const cfg = RECURSO[recurso];
    const max = cfg.max(ficha.derivados);
    const atual = (ficha[cfg.campo] as number | null) ?? max;
    const novo = Math.max(0, Math.min(max, atual + delta));
    if (novo === atual) return;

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

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}

      <div className="lista">
        {estado.map((ficha) => {
          const d = ficha.derivados;
          const recursos: { chave: Recurso; valor: number; max: number }[] = [
            { chave: "pv", valor: (ficha.pv_atual as number | null) ?? d.pvMax, max: d.pvMax },
            { chave: "pe", valor: (ficha.pe_atual as number | null) ?? d.peMax, max: d.peMax },
            { chave: "san", valor: (ficha.san_atual as number | null) ?? d.sanMax, max: d.sanMax },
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
        abrir a ficha dele. Sanidade zerada não trava nada, é só aviso de cor.
      </p>
    </div>
  );
}
