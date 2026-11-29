import type { Metadata } from "next";

import { IconeZap } from "../components/IconeZap";
import { linkWhatsApp, negocio } from "@/lib/dados";

export const metadata: Metadata = {
  title: "Contato e pedidos",
  description:
    "Chame a Fornalha no WhatsApp: pedidos, retirada, delivery no bairro e dúvidas sobre o cardápio.",
};

const linkTel = `tel:+${negocio.whatsapp}`;

export default function Contato() {
  return (
    <main>
      <section className="secao" style={{ paddingBottom: 34 }}>
        <div className="container">
          <p className="rotulo">Contato</p>
          <h1 style={{ fontSize: "clamp(34px, 5.5vw, 54px)", fontWeight: 800, maxWidth: "24ch" }}>
            O jeito mais rápido
            <br />é o WhatsApp.
          </h1>
          <p style={{ color: "var(--farinha-fraca)", maxWidth: "56ch" }}>
            Sem formulário, sem robô, sem fila de espera. Quem responde é a equipe que está no balcão — entre
            18h e 23h respondemos em poucos minutos.
          </p>
        </div>
      </section>

      <section style={{ paddingBottom: 80 }}>
        <div className="container">
          <div className="contato-grid">
            <div className="cartao-contato cartao-contato--zap">
              <h2>Pedir ou perguntar</h2>
              <p>
                Manda o que você quer que a gente confirma o valor e o tempo. Se preferir, é só dizer &quot;quero
                duas margheritas&quot;.
              </p>
              <a
                className="zap-grande"
                href={linkWhatsApp("Oi, vim pelo site e queria fazer um pedido 🍕")}
                target="_blank"
                rel="noopener"
              >
                <IconeZap tamanho={22} />
                Abrir o WhatsApp
              </a>
              <span className="zap-numero">{negocio.whatsappExibicao}</span>
            </div>

            <div className="cartao-contato">
              <h2>Por telefone</h2>
              <p>
                Se preferir falar, é o mesmo número do WhatsApp. Chama que a gente atende entre 17h e 23h30.
              </p>
              <a className="btn btn--linha" href={linkTel}>
                Ligar para a Fornalha
              </a>
              <p style={{ marginTop: 22, fontSize: 14.5 }}>
                <strong style={{ color: "var(--farinha)" }}>E-mail:</strong> não usamos para pedido. Para
                parcerias, eventos e imprensa:{" "}
                <a href={`mailto:${negocio.email}`} style={{ color: "var(--brasa-clara)" }}>
                  {negocio.email}
                </a>
              </p>
            </div>
          </div>

          <div className="duas-colunas" style={{ marginTop: 46, alignItems: "start" }}>
            <div className="cartao-contato">
              <h2>Como pedir em 3 passos</h2>
              <ol style={{ margin: 0, paddingLeft: 20, color: "var(--farinha-fraca)", fontSize: 16 }}>
                <li style={{ marginBottom: 8 }}>
                  Manda um oi no WhatsApp e o que você quer (pode ser o nome ou o número da pizza no
                  cardápio).
                </li>
                <li style={{ marginBottom: 8 }}>
                  A gente confirma o valor, o tempo e se é retirada ou entrega.
                </li>
                <li>Pronto. Retirada no balcão ou entrega no bairro.</li>
              </ol>
            </div>
            <div className="cartao-contato">
              <h2>Eventos e grupos</h2>
              <p>
                Aniversário, confraternização, reunião de trabalho: a gente faz pizza em quantidade e abre o
                salão para grupos acima de 8 pessoas. Fale com o Marcão com pelo menos 2 dias de antecedência.
              </p>
              <a
                className="btn btn--linha"
                href={`mailto:${negocio.email}?subject=${encodeURIComponent("Evento na Fornalha")}`}
              >
                Falar sobre evento
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
