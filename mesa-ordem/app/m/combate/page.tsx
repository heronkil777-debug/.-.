"use client";

import { useCallback, useEffect, useState } from "react";
import { Casca } from "@/lib/vista/Casca";
import { Rastreador } from "@/lib/vista/Combate";
import { pegar } from "@/lib/http";
import type { Acervo } from "@/lib/tipos";

export default function PaginaCombate() {
  const [acervo, setAcervo] = useState<Acervo | null>(null);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      const r = await pegar<{ acervo: Acervo }>("/api/mesa");
      setAcervo(r.acervo);
    } catch (e) {
      setErro((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (!acervo) {
    return (
      <Casca papel="mestre" titulo="Combate">
        {erro ? <div className="aviso erro">{erro}</div> : <p className="fraco">abrindo…</p>}
      </Casca>
    );
  }

  return (
    <Casca papel="mestre" titulo="Combate">
      <Rastreador
        combate={acervo.combate}
        participantes={acervo.participantes}
        personagens={acervo.personagens}
        ameacas={acervo.ameacas}
        ultimo={acervo.ultimo ?? null}
        aoMudar={() => void carregar()}
      />
    </Casca>
  );
}
