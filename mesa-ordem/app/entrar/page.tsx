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
    // enquanto a situação não chega, já mostro a caixa de código utilizável:
    // no celular com internet ruim a tela "abrindo…" sozinha parecia site travado
    return (
      <div className="app">
        <main className="conteudo entrada">
          <h1>Mesa</h1>
          <div className="cartao">
            <p className="fraco" style={{ marginBottom: "0.7rem" }}>
              Entre com o código que o mestre te passou.
            </p>
            <form onSubmit={entrar}>
              <div className="campo">
                <label htmlFor="codigo-cedo">Código</label>
                <input
                  id="codigo-cedo"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.trim())}
                  autoComplete="off"
                  placeholder="ex.: ccxq4e4m ou MESTRE-XXXX-XXXX"
                  style={{ width: "100%" }}
                />
              </div>
              <button
                type="submit"
                className="principal"
                disabled={indo || !codigo}
                style={{ width: "100%" }}
              >
                {indo ? "entrando…" : "entrar"}
              </button>
            </form>
            {erro ? (
              <div className="aviso erro" style={{ marginTop: "0.6rem" }}>
                {erro}
              </div>
            ) : null}
            <p className="fraco" style={{ fontSize: "0.78rem", marginTop: "0.6rem" }}>
              Vai abrir a mesa? O mestre também pode criar a mesa por aqui.
            </p>
          </div>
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
        <p className="fraco" style={{ marginBottom: "0.6rem" }}>
          Ficha, dados e combate de Ordem Paranormal. Sem usuário, sem senha: só o código.
        </p>

        {/* três códigos chegam aqui pelo mesmo campo: dizer o que cada um abre
            evita o mestre colar o próprio código no grupo do WhatsApp */}
        <div className="cartao tres-codigos" style={{ marginBottom: "0.8rem" }}>
          <div className="minusculo" style={{ marginBottom: "0.4rem" }}>
            o que cada código faz
          </div>
          <div className="tres-linha">
            <span className="mestre-chave-selo">mestre</span>
            <span>
              <b className="codigo-mestre-topo">MESTRE-XXXX-XXXX</b> — abre a mesa inteira e edita
              qualquer ficha. <b>Este não vai no grupo.</b>
            </span>
          </div>
          <div className="tres-linha">
            <span className="etiqueta">ficha</span>
            <span>
              seis letras minúsculas (<b>ryucw7</b>) — abre só a ficha de um jogador.
            </span>
          </div>
          <div className="tres-linha">
            <span className="etiqueta">convite</span>
            <span>o link <b>/entrar?c=…</b> que o mestre manda — cria a própria ficha.</span>
          </div>
        </div>

        {erro ? <Aviso tipo="erro">{erro}</Aviso> : null}

        {situacao.temMesa ? (
          <form className="cartao" onSubmit={entrar}>
            <div className="campo">
              <label htmlFor="codigo">Seu código</label>
              <input
                id="codigo"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="cole o link, o código da ficha ou o código MESTRE-…"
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
              Jogador: seis letras minúsculas (ou o link pronto). Mestre: o código grande em{" "}
              <b>MESTRE-XXXX-XXXX</b>, que abre a mesa inteira.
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
