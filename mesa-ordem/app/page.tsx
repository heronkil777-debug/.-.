"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { pegar } from "@/lib/http";

type Situacao = { configurado: boolean; papel: { tipo: string } | null; temMesa: boolean };

/** A porta de entrada: manda cada um para o lado que é dele. */
export default function Raiz() {
  const router = useRouter();

  useEffect(() => {
    pegar<Situacao>("/api/situacao")
      .then((s) => {
        if (s.papel?.tipo === "mestre") router.replace("/m");
        else if (s.papel?.tipo === "jogador") router.replace("/f");
        else router.replace("/entrar");
      })
      .catch(() => router.replace("/entrar"));
  }, [router]);

  return (
    <div className="app">
      <main className="conteudo">
        <p className="fraco">abrindo…</p>
      </main>
    </div>
  );
}
