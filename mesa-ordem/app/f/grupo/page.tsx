"use client";

import { useEffect, useState } from "react";
import { Casca } from "@/lib/vista/Casca";
import { Equipe } from "@/lib/vista/Equipe";
import { pegar } from "@/lib/http";

/**
 * "O grupo": quem está na mesa e como está cada um.
 *
 * Era o único pedido que faltava da lista do grupo: o jogador não tinha como
 * ver a vida dos colegas sem o mestre falar. Aqui é só barra — a ficha alheia
 * continua fechada.
 */
export default function Grupo() {
  const [eu, setEu] = useState<string | null>(null);

  useEffect(() => {
    pegar<{ eu: string | null }>("/api/mesa")
      .then((r) => setEu(r.eu))
      .catch(() => null);
  }, []);

  return (
    <Casca papel="jogador" titulo="O grupo">
      <div className="cartao">
        <div className="cartao-titulo">
          <h2>Quem está na mesa</h2>
          <span className="fraco" style={{ fontSize: "0.78rem" }}>
            vida · esforço · sanidade
          </span>
        </div>
        <Equipe eu={eu} />
        <p className="fraco" style={{ fontSize: "0.78rem", marginTop: "0.55rem" }}>
          Só as barras: a ficha de cada um continua sendo de cada um. Os números se atualizam
          sozinhos enquanto a cena corre.
        </p>
      </div>
    </Casca>
  );
}
