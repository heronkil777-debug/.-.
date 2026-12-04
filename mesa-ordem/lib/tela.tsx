"use client";

/** Peças de tela usadas em mais de um lugar. */

import { useEffect, useRef, useState } from "react";

export function Aviso({ tipo, children }: { tipo: "erro" | "bom" | "neutro"; children: React.ReactNode }) {
  if (!children) return null;
  return <div className={`aviso ${tipo}`}>{children}</div>;
}

/** Guarda um valor na tela e salva depois de uma pausa (sem botão salvar). */
export function useSalvarDepois<T>(valor: T, salvar: (v: T) => Promise<unknown>, atraso = 700) {
  const primeiro = useRef(true);
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo" | "erro">("parado");
  const [erro, setErro] = useState("");
  const ultimo = useRef<unknown>(valor);

  useEffect(() => {
    if (primeiro.current) {
      primeiro.current = false;
      ultimo.current = valor;
      return;
    }
    if (JSON.stringify(ultimo.current) === JSON.stringify(valor)) return;
    ultimo.current = valor;
    setEstado("salvando");
    const t = setTimeout(() => {
      salvar(valor)
        .then(() => {
          setEstado("salvo");
          setErro("");
        })
        .catch((e: Error) => {
          setEstado("erro");
          setErro(e.message);
        });
    }, atraso);
    return () => clearTimeout(t);
  }, [valor, salvar, atraso]);

  return { estado, erro };
}

export function SeloSalvo({ estado, erro }: { estado: string; erro: string }) {
  if (estado === "salvando") return <span className="fraco">salvando…</span>;
  if (estado === "salvo") return <span className="fraco" style={{ color: "var(--verde)" }}>salvo</span>;
  if (estado === "erro") return <span className="fraco" style={{ color: "var(--vermelho)" }}>{erro || "não salvou"}</span>;
  return null;
}

/** Imagem que sobe para o balde e devolve o caminho guardado. */
export function useImagem() {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  async function escolher(arquivo: File): Promise<{ caminho: string; link: string } | null> {
    setEnviando(true);
    setErro("");
    try {
      const forma = new FormData();
      forma.append("arquivo", arquivo);
      const r = await fetch("/api/imagem", { method: "POST", body: forma });
      const json = (await r.json()) as { caminho?: string; link?: string; erro?: string };
      if (!r.ok) throw new Error(json.erro ?? "não subiu");
      return { caminho: json.caminho!, link: json.link ?? "" };
    } catch (e) {
      setErro((e as Error).message);
      return null;
    } finally {
      setEnviando(false);
    }
  }

  return { escolher, enviando, erro };
}

/** Os links assinados das imagens vencem; isto renova quando precisa. */
export function useLink(caminho: string | null | undefined) {
  const [link, setLink] = useState("");
  useEffect(() => {
    if (!caminho) {
      setLink("");
      return;
    }
    if (/^https?:/.test(caminho)) {
      setLink(caminho);
      return;
    }
    let vivo = true;
    fetch(`/api/imagem?caminho=${encodeURIComponent(caminho)}`)
      .then((r) => r.json())
      .then((j: { link?: string }) => {
        if (vivo && j.link) setLink(j.link);
      })
      .catch(() => null);
    return () => {
      vivo = false;
    };
  }, [caminho]);
  return link;
}

export function numeral(n: number): string {
  return new Intl.NumberFormat("pt-BR").format(n);
}
