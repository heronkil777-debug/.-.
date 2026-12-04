"use client";

import { useCallback, useEffect, useState } from "react";
import { pegar } from "../http";
import type { Acervo, Personagem } from "../tipos";
import { FichaCompleta } from "./Ficha";

/**
 * Puxa a ficha no navegador e mantém viva. Serve para o mestre e para o
 * jogador; o que muda é se pode editar e o que aparece em volta.
 */
export function FichaViva({
  id,
  mestre,
  aviso,
  codigo,
  somenteLeitura,
}: {
  id?: string;
  mestre: boolean;
  aviso?: string;
  codigo?: React.ReactNode;
  somenteLeitura?: boolean;
}) {
  const [acervo, setAcervo] = useState<Acervo | null>(null);
  const [erro, setErro] = useState("");
  const [eu, setEu] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await pegar<{ acervo: Acervo; eu: string | null }>("/api/mesa");
      setAcervo(r.acervo);
      setEu(r.eu);
    } catch (e) {
      setErro((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (erro) return <div className="aviso erro">{erro}</div>;
  if (!acervo) return <p className="fraco">abrindo a ficha…</p>;

  const alvo: Personagem | undefined = id
    ? acervo.personagens.find((p) => p.id === id)
    : acervo.personagens[0];

  if (!alvo) {
    return (
      <div className="vazio">
        {mestre
          ? "Essa ficha não existe mais. Volte para a lista de fichas."
          : "Não achei a sua ficha. Peça o código de novo ao mestre."}
      </div>
    );
  }

  return (
    <>
      {aviso ? (
        <div className="cartao" style={{ marginBottom: "0.7rem" }}>
          <div className="entre linha">
            <span className="fraco" style={{ fontSize: "0.85rem" }}>{aviso}</span>
            {codigo}
          </div>
        </div>
      ) : null}

      <FichaCompleta
        key={alvo.id + alvo.atualizado_em}
        personagem={alvo}
        pericias={acervo.pericias.filter((x) => x.personagem_id === alvo.id)}
        itens={acervo.itens.filter((x) => x.personagem_id === alvo.id)}
        poderes={acervo.poderes.filter((x) => x.personagem_id === alvo.id)}
        mestre={mestre || eu === alvo.id}
        somenteLeitura={somenteLeitura}
        aoRecarregar={() => void carregar()}
      />
    </>
  );
}
