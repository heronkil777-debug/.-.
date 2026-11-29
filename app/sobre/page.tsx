import type { Metadata } from "next";
import Image from "next/image";

import { negocio } from "@/lib/dados";

export const metadata: Metadata = {
  title: "Sobre",
  description:
    "Oito anos de Fornalha: o forno de tijolo, o Marcão e a equipe que abre a massa na mão todos os dias.",
};

export default function Sobre() {
  return (
    <main>
      <section className="secao" style={{ paddingBottom: 30 }}>
        <div className="container">
          <p className="rotulo">Desde {negocio.desde}</p>
          <h1 style={{ fontSize: "clamp(34px, 5.5vw, 54px)", fontWeight: 800, maxWidth: "20ch" }}>
            Um forno de tijolo
            <br />e uma teimosia.
          </h1>
        </div>
      </section>

      <section className="secao" style={{ paddingTop: 0 }}>
        <div className="container duas-colunas">
          <div>
            <div className="foto-moldura">
              <Image
                src="/images/equipe.jpg"
                alt="Marcão e a equipe da Fornalha em frente ao forno a lenha"
                width={1536}
                height={1024}
                sizes="(max-width: 900px) 100vw, 540px"
                priority
              />
            </div>
            <p className="foto-legenda">Marcão à direita, com a equipe que está aqui desde o primeiro ano.</p>
          </div>
          <div>
            <p className="paragrafo">
              A Fornalha começou em {negocio.desde}, numa garagem na Vila Formosa, com um forno de tijolo que
              o Marcão levantou com um pedreiro amigo. Quatro mesas, um cardápio de cinco pizzas e a ideia de
              que pizza boa não precisa ser caríssima — só precisa ser feita com cuidado.
            </p>
            <p className="paragrafo">
              Oito anos depois, o forno é o mesmo, só maior. A equipe cresceu para três pizzaiolos e a gente
              continua abrindo massa à mão todos os dias, às 14h, para servir às 18h.
            </p>
            <p className="paragrafo">
              Não viramos rede. Não temos franquia. Não temos 40 sabores. O que temos é o forno aceso, a
              vizinhança que voltou e o compromisso de não servir nada que a gente não comeria.
            </p>
            <div className="numeros">
              <div>
                <div className="numero__valor">{negocio.desde}</div>
                <div className="numero__rotulo">primeiro forno</div>
              </div>
              <div>
                <div className="numero__valor">3</div>
                <div className="numero__rotulo">pizzaiolos</div>
              </div>
              <div>
                <div className="numero__valor">90s</div>
                <div className="numero__rotulo">de forno por pizza</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="secao secao--tom">
        <div className="container">
          <div className="secao__cabeca">
            <p className="rotulo">Na prática</p>
            <h2>Do que a gente não abre mão</h2>
          </div>
          <div className="trinca">
            <figure>
              <Image
                src="/images/massa.jpg"
                alt="Massa sendo aberta na mão com farinha"
                width={1536}
                height={1024}
                sizes="(max-width: 900px) 100vw, 360px"
              />
              <figcaption>
                <b>Massa de 48 horas.</b> Farinha, água, sal e fermento. Nada de conservante — o tempo faz o
                trabalho.
              </figcaption>
            </figure>
            <figure>
              <Image
                src="/images/forno.jpg"
                alt="Pizza assando no forno a lenha"
                width={1536}
                height={1024}
                sizes="(max-width: 900px) 100vw, 360px"
              />
              <figcaption>
                <b>Forno a lenha, todos os dias.</b> Lenha de eucalipto, 450 °C, 90 segundos por pizza.
              </figcaption>
            </figure>
            <figure>
              <Image
                src="/images/salao.jpg"
                alt="Salão da pizzaria à noite"
                width={1536}
                height={1024}
                sizes="(max-width: 900px) 100vw, 360px"
              />
              <figcaption>
                <b>Salão de verdade.</b> Mesa de madeira, luz baixa, conversa no volume normal.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="secao">
        <div className="container" style={{ maxWidth: 760 }}>
          <p className="script" style={{ fontSize: "clamp(28px, 4vw, 40px)" }}>
            “Se a pizza não ficar boa, a culpa é minha. Pode voltar que eu faço outra.”
          </p>
          <p style={{ color: "var(--farinha-fraca)", marginTop: 18 }}>— Marcão, dono da Fornalha</p>
        </div>
      </section>
    </main>
  );
}
