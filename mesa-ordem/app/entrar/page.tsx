"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { mandar, pegar } from "@/lib/http";
import { Aviso } from "@/lib/tela";

type Situacao = { configurado: boolean; papel: { tipo: string } | null; temMesa: boolean };
type Resposta = { ok: boolean; papel: string; destino: string };

export default function Entrar() {
  const router = useRouter();
  const [situacao, setSituacao] = useState<Situacao | null>(null);
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [indo, setIndo] = useState(false);
  const [nomeMesa, setNomeMesa] = useState("Mesa do Joaquim");

  useEffect(() => {
    pegar<Situacao>("/api/situacao")
      .then((s) => {
        setSituacao(s);
        if (s.papel?.tipo === "mestre") router.replace("/m");
        if (s.papel?.tipo === "jogador") router.replace("/f");
      })
      .catch((e: Error) => setErro(e.message));
  }, [router]);

  // aceita link colado: .../f/abc123 → abc123
  useEffect(() => {
    const daUrl = new URLSearchParams(window.location.search).get("c");
    if (daUrl) setCodigo(daUrl);
  }, []);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setIndo(true);
    setErro("");
    try {
      const r = await mandar<Resposta>("/api/entrar", "POST", { codigo });
      router.replace(r.destino);
      router.refresh();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setIndo(false);
    }
  }

  async function abrirMesa() {
    setIndo(true);
    setErro("");
    try {
      await mandar("/api/abrir", "POST", { nome: nomeMesa });
      router.replace("/m");
      router.refresh();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setIndo(false);
    }
  }

  if (!situacao) {
    return (
      <div className="app">
        <main className="conteudo">
          <p className="fraco">abrindo…</p>
        </main>
      </div>
    );
  }

  if (!situacao.configurado) {
    return (
      <div className="app">
        <main className="conteudo entrada">
          <h1>Mesa</h1>
          <div className="cartao">
            <Aviso tipo="neutro">
              O banco ainda não está ligado. Falta pôr as chaves do Supabase no arquivo de
              ambiente (<span className="codigo-grande">.env.local</span>) e reiniciar o site.
            </Aviso>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <main className="conteudo entrada">
        <h1>Mesa</h1>
        <p className="fraco" style={{ marginBottom: "1rem" }}>
          Ficha, dados e combate de Ordem Paranormal. Sem usuário, sem senha: só o código.
        </p>

        {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}

        {situacao.temMesa ? (
          <form className="cartao" onSubmit={entrar}>
            <div className="campo">
              <label htmlFor="codigo">Seu código</label>
              <input
                id="codigo"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="cole o link ou o código"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                autoFocus
              />
            </div>
            <button className="principal" type="submit" disabled={indo || !codigo.trim()} style={{ width: "100%" }}>
              {indo ? "entrando…" : "entrar"}
            </button>
            <p className="fraco" style={{ marginTop: "0.6rem" }}>
              O mestre tem o código da mesa. Cada jogador tem o seu.
            </p>
          </form>
        ) : (
          <div className="cartao">
            <h2 style={{ marginBottom: "0.4rem" }}>Primeira vez</h2>
            <p className="fraco" style={{ marginBottom: "0.7rem" }}>
              A mesa ainda não foi aberta. Ao abrir, eu crio o código do mestre e já deixo três
              fichas de exemplo e as ameaças base para você não começar do zero.
            </p>
            <div className="campo">
              <label htmlFor="mesa">Nome da mesa</label>
              <input id="mesa" value={nomeMesa} onChange={(e) => setNomeMesa(e.target.value)} />
            </div>
            <button className="principal" onClick={abrirMesa} disabled={indo} style={{ width: "100%" }}>
              {indo ? "abrindo…" : "abrir a mesa"}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
