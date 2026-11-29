import type { Metadata } from "next";
import Link from "next/link";

import { linkMapa, linkOpenStreetMap, linkWhatsApp, negocio } from "@/lib/dados";

export const metadata: Metadata = {
  title: "Onde estamos e horário",
  description:
    "Endereço, horário de funcionamento e como pedir na Fornalha: salão, retirada ou delivery no bairro.",
};

export default function Locais() {
  const { endereco, horarios, servico } = negocio;

  return (
    <main>
      <section className="secao" style={{ paddingBottom: 34 }}>
        <div className="container">
          <p className="rotulo">Como chegar</p>
          <h1 style={{ fontSize: "clamp(34px, 5.5vw, 54px)", fontWeight: 800 }}>Onde a gente está</h1>
        </div>
      </section>

      <section style={{ paddingBottom: 80 }}>
        <div className="container">
          <div className="duas-colunas" style={{ alignItems: "start" }}>
            <div className="mapa">
              {/* Bloco de mapa desenhado no próprio site, sem chave de API e sem
                  rastrear o visitante. Os botões levam ao mapa de verdade. */}
              <div className="mapa__arte" aria-hidden="true">
                <svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" role="presentation">
                  <defs>
                    <pattern id="grade" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M40 0H0V40" fill="none" stroke="rgba(242,232,213,0.07)" strokeWidth="1" />
                    </pattern>
                  </defs>
                  <rect width="400" height="260" fill="#221d19" />
                  <rect width="400" height="260" fill="url(#grade)" />
                  <path d="M0 168 H400" stroke="rgba(242,232,213,0.16)" strokeWidth="9" />
                  <path d="M132 0 V260" stroke="rgba(242,232,213,0.13)" strokeWidth="7" />
                  <path d="M300 0 V260" stroke="rgba(242,232,213,0.09)" strokeWidth="4" />
                  <circle cx="200" cy="126" r="26" fill="rgba(217,72,31,0.18)" />
                  <circle cx="200" cy="126" r="9" fill="#d9481f" />
                  <circle cx="200" cy="126" r="3.5" fill="#f2e8d5" />
                </svg>
              </div>
              <div className="mapa__texto">
                <p className="mapa__rotulo">
                  {endereco.bairro} · {endereco.cidade}
                </p>
                <p className="mapa__endereco">{endereco.rua}</p>
                <div className="mapa__acoes">
                  <a className="btn btn--brasa" href={linkMapa} target="_blank" rel="noopener">
                    Abrir no Google Maps
                  </a>
                  <a className="btn btn--linha" href={linkOpenStreetMap} target="_blank" rel="noopener">
                    OpenStreetMap
                  </a>
                </div>
              </div>
            </div>

            <div>
              <dl className="info-lista">
                <li>
                  <dt>Endereço</dt>
                  <dd>
                    {endereco.rua} — {endereco.bairro}
                    <br />
                    {endereco.referencia}
                  </dd>
                </li>
                <li>
                  <dt>Horário</dt>
                  <dd>
                    <div className="horario">
                      {horarios.map((h) => (
                        <span key={h.dias}>
                          <b>{h.dias}</b> {h.horas}
                        </span>
                      ))}
                      <em className="hoje">
                        O forno acende às 17h e a última pizza sai 30 min antes de fechar.
                      </em>
                    </div>
                  </dd>
                </li>
                <li>
                  <dt>No salão</dt>
                  <dd>{servico.salao}</dd>
                </li>
                <li>
                  <dt>Retirada</dt>
                  <dd>{servico.retirada}</dd>
                </li>
                <li>
                  <dt>Delivery</dt>
                  <dd>{servico.delivery}</dd>
                </li>
              </dl>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 26 }}>
                <a
                  className="btn btn--brasa"
                  href={linkWhatsApp("Oi, vim pelo site da Fornalha.")}
                  target="_blank"
                  rel="noopener"
                >
                  Pedir no WhatsApp
                </a>
                <Link className="btn btn--linha" href="/cardapio">
                  Ver cardápio
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="secao secao--tom">
        <div className="container">
          <div className="secao__cabeca">
            <p className="rotulo">Antes de vir</p>
            <h2>Três coisas que ajudam</h2>
          </div>
          <div className="trinca">
            <div>
              <h3 style={{ fontSize: 19, marginBottom: 6 }}>Sexta e sábado enche</h3>
              <p style={{ color: "var(--farinha-fraca)", fontSize: 15.5, margin: 0 }}>
                Entre 19h30 e 21h a espera pode passar de 30 min. Chegar antes das 19h ou depois das 21h30
                resolve.
              </p>
            </div>
            <div>
              <h3 style={{ fontSize: 19, marginBottom: 6 }}>Estacionamento</h3>
              <p style={{ color: "var(--farinha-fraca)", fontSize: 15.5, margin: 0 }}>
                Tem vaga na rua em frente e um estacionamento pago a 40 metros, ao lado da farmácia.
              </p>
            </div>
            <div>
              <h3 style={{ fontSize: 19, marginBottom: 6 }}>Acessibilidade</h3>
              <p style={{ color: "var(--farinha-fraca)", fontSize: 15.5, margin: 0 }}>
                Entrada sem degrau pela lateral. Banheiro adaptado. Se precisar de ajuda, chame no zap que a
                gente recebe.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
