"use client";

import { useEffect, useState } from "react";

type Modo = "carregando" | "criar" | "entrar" | "recuperar" | "sem-nuvem";

/**
 * Porta de entrada do painel.
 * Primeira vez: escolhe a senha e recebe o código de recuperação em .txt.
 * Depois: só a senha. Se esquecer, o código do .txt devolve o acesso.
 */
export function Acesso({ aoEntrar }: { aoEntrar: () => void }) {
  const [modo, setModo] = useState<Modo>("carregando");
  const [senha, setSenha] = useState("");
  const [repetir, setRepetir] = useState("");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [recuperacao, setRecuperacao] = useState<string | null>(null);
  const [baixou, setBaixou] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/situacao", { credentials: "same-origin" });
        const d = (await r.json()) as {
          configurada: boolean;
          logado: boolean;
          faltaSenha: boolean;
        };
        if (!d.configurada) return setModo("sem-nuvem");
        if (d.logado) return aoEntrar();
        setModo(d.faltaSenha ? "criar" : "entrar");
      } catch {
        setModo("sem-nuvem");
      }
    })();
  }, [aoEntrar]);

  const enviar = async (caminho: string, corpo: unknown) => {
    setOcupado(true);
    setErro("");
    try {
      const r = await fetch(caminho, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(corpo),
      });
      if (!r.ok) {
        setErro((await r.text()) || "não deu certo");
        return;
      }
      const d = (await r.json()) as { recuperacao?: string };
      if (d.recuperacao) {
        setRecuperacao(d.recuperacao);
        return;
      }
      aoEntrar();
    } catch {
      setErro("não consegui falar com o servidor");
    } finally {
      setOcupado(false);
    }
  };

  const criar = () => {
    if (senha.length < 6) return setErro("a senha precisa de pelo menos 6 caracteres");
    if (senha !== repetir) return setErro("as duas senhas não são iguais");
    void enviar("/api/criar-senha", { senha });
  };

  const entrar = () => {
    if (!senha) return setErro("digite a senha");
    void enviar("/api/entrar", { senha });
  };

  const recuperarAgora = () => {
    if (senha.length < 6) return setErro("a senha nova precisa de pelo menos 6 caracteres");
    if (!codigo.trim()) return setErro("digite o código do arquivo .txt");
    void enviar("/api/recuperar", { senhaNova: senha, codigo });
  };

  const baixarCodigo = (cod: string) => {
    const conteudo = [
      "ESTÚDIO DE VOZ — CÓDIGO DE RECUPERAÇÃO",
      "",
      `Código: ${cod}`,
      "",
      "Guarde este arquivo. Ele devolve o acesso se você esquecer a senha.",
      "Vale uma vez só: ao usar, o site gera um código novo.",
      `Gerado em: ${new Date().toLocaleString("pt-BR")}`,
      "",
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([conteudo], { type: "text/plain" }));
    a.download = "codigo-recuperacao-estudio.txt";
    a.click();
    setBaixou(true);
  };

  // ---- telas ----

  if (modo === "carregando") {
    return <div className="cartao fraco">Abrindo o cofre…</div>;
  }

  if (modo === "sem-nuvem") {
    return (
      <div className="cartao">
        <div className="olho">sem cofre</div>
        <h2 style={{ fontSize: "1.2rem", margin: "6px 0 8px" }}>
          O cofre ainda não está ligado
        </h2>
        <p style={{ fontSize: "0.9rem", margin: 0 }}>
          O Estúdio continua funcionando no aparelho. Assim que o cofre for ligado, esta
          porta pede a senha — e aí os áudios passam a abrir de qualquer celular.
        </p>
      </div>
    );
  }

  if (recuperacao) {
    return (
      <div className="cartao">
        <div className="olho">guarde agora</div>
        <h2 style={{ fontSize: "1.25rem", margin: "6px 0 10px" }}>
          Este é o seu código de recuperação
        </h2>
        <p style={{ fontSize: "0.9rem", marginTop: 0 }}>
          Sem ele, senha esquecida é senha perdida. Ele vale uma vez só e é salvo num
          arquivo .txt — guarda no Drive ou manda no seu próprio zap.
        </p>

        <div
          className="cartao"
          style={{
            fontFamily: "var(--fonte-numero, monospace)",
            fontSize: "1.5rem",
            letterSpacing: "0.12em",
            textAlign: "center",
            padding: "1rem",
            background: "rgba(0,0,0,.45)",
            wordBreak: "break-all",
          }}
        >
          {recuperacao}
        </div>

        <div className="linha espaco" style={{ gap: 8 }}>
          <button type="button" className="btn btn-principal" onClick={() => baixarCodigo(recuperacao)}>
            {baixou ? "Baixar de novo" : "Baixar o .txt"}
          </button>
          <button
            type="button"
            className="btn btn-fantasma"
            onClick={() => {
              void navigator.clipboard?.writeText(recuperacao);
            }}
          >
            copiar
          </button>
        </div>

        <button
          type="button"
          className="btn btn-principal btn-grande espaco"
          disabled={!baixou}
          onClick={aoEntrar}
          style={{ opacity: baixou ? 1 : 0.5 }}
        >
          {baixou ? "Entrar no Estúdio" : "Baixe o .txt para continuar"}
        </button>
      </div>
    );
  }

  const ehCriar = modo === "criar";
  const ehRecuperar = modo === "recuperar";

  return (
    <div className="cartao">
      <div className="olho">{ehCriar ? "primeira vez" : ehRecuperar ? "recuperar acesso" : "seu estúdio"}</div>
      <h2 style={{ fontSize: "1.3rem", margin: "6px 0 10px" }}>
        {ehCriar ? "Escolha a sua senha" : ehRecuperar ? "Nova senha + código" : "Entre com a sua senha"}
      </h2>
      <p style={{ fontSize: "0.9rem", marginTop: 0 }}>
        {ehCriar
          ? "É o que protege seus áudios no cofre. Depois de escolher, eu te dou um código de recuperação."
          : ehRecuperar
            ? "Cola o código do arquivo .txt que você guardou e escolhe a senha nova."
            : "Só você entra aqui. Seus áudios ficam no seu cofre."}
      </p>

      <label className="fader-rotulo" htmlFor="senha">
        {ehRecuperar ? "senha nova" : "senha"}
      </label>
      <input
        id="senha"
        type="password"
        autoComplete={ehCriar ? "new-password" : "current-password"}
        value={senha}
        onChange={(e) => setSenha(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") (ehCriar ? criar : ehRecuperar ? recuperarAgora : entrar)();
        }}
        placeholder="pelo menos 6 caracteres"
        style={campo}
      />

      {ehCriar && (
        <>
          <label className="fader-rotulo" htmlFor="rep" style={{ display: "block", marginTop: 10 }}>
            repete a senha
          </label>
          <input
            id="rep"
            type="password"
            autoComplete="new-password"
            value={repetir}
            onChange={(e) => setRepetir(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && criar()}
            style={campo}
          />
        </>
      )}

      {ehRecuperar && (
        <>
          <label className="fader-rotulo" htmlFor="cod" style={{ display: "block", marginTop: 10 }}>
            código do arquivo .txt
          </label>
          <input
            id="cod"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="XXXX-XXXX-XXXX-XXXX"
            style={{ ...campo, letterSpacing: "0.08em", textTransform: "uppercase" }}
          />
        </>
      )}

      {erro && (
        <div className="aviso espaco" style={{ color: "#eda08f" }}>
          {erro}
        </div>
      )}

      <button
        type="button"
        className="btn btn-principal btn-grande espaco"
        disabled={ocupado}
        onClick={ehCriar ? criar : ehRecuperar ? recuperarAgora : entrar}
      >
        {ocupado ? "…" : ehCriar ? "Criar senha" : ehRecuperar ? "Trocar senha e entrar" : "Entrar"}
      </button>

      <p
        className="fraco"
        style={{ fontSize: "0.76rem", margin: "0.7rem 0 0", lineHeight: 1.5, userSelect: "none" }}
      >
        Sem cadastro e sem e-mail: só a senha que você escolher.
      </p>

      <div className="linha entre espaco" style={{ fontSize: "0.82rem" }}>
        {modo === "entrar" ? (
          <button type="button" className="btn btn-icone btn-fantasma" onClick={() => { setModo("recuperar"); setErro(""); }}>
            esqueci a senha
          </button>
        ) : (
          <button type="button" className="btn btn-icone btn-fantasma" onClick={() => { setModo("entrar"); setErro(""); }}>
            já tenho senha
          </button>
        )}
        <span className="fraco" style={{ userSelect: "none" }}>
          sem cadastro
        </span>
      </div>
    </div>
  );
}

const campo: React.CSSProperties = {
  width: "100%",
  padding: "0.7rem",
  borderRadius: 8,
  background: "rgba(0,0,0,.35)",
  border: "1px solid var(--linha-forte)",
  marginTop: 4,
};
