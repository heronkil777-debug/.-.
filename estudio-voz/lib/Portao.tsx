"use client";

import { useCallback, useEffect, useState } from "react";
import { Acesso } from "./Acesso";
import { iniciar, ligarFila, sincronizar } from "./sync";

type Estado = "checando" | "aberto" | "fechado" | "sem-nuvem";

/**
 * O portão do painel.
 *
 * Se a nuvem estiver configurada, exige senha. Se não estiver (ou se o
 * visitante já estiver logado), abre direto. Em nenhum caso a tela espera a
 * rede para mostrar conteúdo: o que está no aparelho aparece na hora.
 */
export function Portao({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<Estado>("checando");

  const abrir = useCallback(() => {
    setEstado("aberto");
    void iniciar().then(() => sincronizar());
  }, []);

  // com o painel trancado, menu e player não fazem sentido: esconde
  useEffect(() => {
    const trancado = estado === "fechado" || estado === "checando";
    document.body.dataset.trancado = trancado ? "1" : "0";
    return () => {
      document.body.dataset.trancado = "0";
    };
  }, [estado]);

  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const r = await fetch("/api/situacao", { credentials: "same-origin" });
        const d = (await r.json()) as { configurada: boolean; logado: boolean };
        if (!vivo) return;
        if (!d.configurada) {
          setEstado("sem-nuvem");
          void iniciar();
          return;
        }
        // NUNCA abrir por engano: só entra com sessão confirmada.
        // Se o servidor disse "configurada" e "não logado", a porta fecha —
        // mesmo que a leitura tenha vindo estranha.
        if (d.logado === true) {
          abrir();
          return;
        }
        setEstado("fechado");
      } catch {
        // sem rede para checar: deixa entrar no que está no aparelho
        if (vivo) {
          setEstado("sem-nuvem");
          void iniciar();
        }
      }
    })();
    const desligar = ligarFila();
    return () => {
      vivo = false;
      desligar();
    };
  }, [abrir]);

  if (estado === "checando") {
    return <div className="cartao fraco">Abrindo o Estúdio…</div>;
  }

  if (estado === "fechado") {
    return <Acesso aoEntrar={abrir} />;
  }

  return <>{children}</>;
}
