"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { mandar } from "../http";

/**
 * Apagar ficha (só o mestre vê). Pede confirmação em dois toques porque é
 * irreversível — mas o histórico de rolagens, os handouts e o combate ficam.
 */
export function ApagarFicha({ id, nome }: { id: string; nome: string }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState("");

  async function apagar() {
    setIndo(true);
    setErro("");
    try {
      await mandar(`/api/ficha/apagar?id=${encodeURIComponent(id)}`, "DELETE");
      router.push("/m/fichas");
      router.refresh();
    } catch (e) {
      setErro((e as Error).message);
      setIndo(false);
    }
  }

  return (
    <div>
      {erro ? <div className="aviso erro">{erro}</div> : null}

      {confirmando ? (
        <div className="linha" style={{ gap: "0.35rem" }}>
          <button className="perigo pequeno" disabled={indo} onClick={() => void apagar()}>
            {indo ? "apagando…" : `apagar ${nome}`}
          </button>
          <button className="fantasma pequeno" disabled={indo} onClick={() => setConfirmando(false)}>
            deixar como está
          </button>
        </div>
      ) : (
        <button className="fantasma pequeno" onClick={() => setConfirmando(true)} title="apagar esta ficha">
          apagar ficha
        </button>
      )}
    </div>
  );
}
