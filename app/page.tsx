import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { negocio } from "@/lib/dados";

export const metadata: Metadata = {
  description: negocio.descricaoCurta,
};

export default function Inicio() {
  return (
    <main>
      {/* A capa é a imagem que define o clima: o forno aceso e a pizza assando. */}
      <section className="abertura">
        <Image
          className="abertura__foto"
          src="/images/forno.jpg"
          alt="Pizza assando dentro do forno a lenha, com as chamas acesas ao lado"
          fill
          priority
          sizes="100vw"
          style={{ objectFit: "cover", objectPosition: "50% 55%" }}
        />
        <div className="container">
          <div className="abertura__texto">
            <p className="rotulo">
              Pizzaria artesanal · desde {negocio.desde}
            </p>
            <h1>{negocio.nome}</h1>
            <p className="abertura__frase">{negocio.frase}</p>
            <p className="abertura__detalhe">
              Massa aberta na mão todos os dias. Forno a lenha a 450&nbsp;°C. Nada de congelado.
            </p>
            <div className="abertura__acoes">
              <Link className="btn btn--brasa btn--grande" href="/cardapio">
                Ver cardápio
              </Link>
              <Link className="btn btn--linha btn--grande" href="/locais">
                Horário e endereço
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="faixa">
        <div className="container faixa__interior">
          <span>
            <span className="faixa__ponto">●</span> <strong>Aberto hoje</strong> até 23h30
          </span>
          <span>
            <span className="faixa__ponto">●</span> Forno a lenha, <strong>não é forno elétrico</strong>
          </span>
          <span>
            <span className="faixa__ponto">●</span> Salão, retirada e delivery no bairro
          </span>
        </div>
      </div>

      <section className="secao">
        <div className="container duas-colunas">
          <div>
            <div className="foto-moldura">
              <Image
                src="/images/massa.jpg"
                alt="Mãos enfarinhadas abrindo a massa da pizza"
                width={1536}
                height={1024}
                sizes="(max-width: 900px) 100vw, 540px"
              />
            </div>
            <p className="foto-legenda">
              A massa é aberta na mão, uma a uma — é o que dá a borda irregular.
            </p>
          </div>
          <div>
            <p className="rotulo">Como a gente trabalha</p>
            <h2 style={{ fontSize: "clamp(30px, 4.4vw, 44px)", fontWeight: 800 }}>
              Fermentação longa,
              <br />
              forno quente,
              <br />
              ninguém com pressa.
            </h2>
            <p className="paragrafo" style={{ marginTop: 18 }}>
              A massa descansa 48 horas antes de virar pizza. O molho é de tomate italiano e azeite, sem
              açúcar. O forno chega a 450&nbsp;°C e a pizza fica lá dentro 90 segundos — o tempo de a borda
              inflar e manchar de preto no ponto certo.
            </p>
            <p className="paragrafo">
              Não temos 40 sabores. Temos os que a gente sabe fazer bem.
            </p>
            <Link className="btn btn--linha" href="/sobre" style={{ marginTop: 10 }}>
              Conhecer a história
            </Link>
          </div>
        </div>
      </section>

      <section className="secao secao--tom">
        <div className="container">
          <div className="secao__cabeca">
            <p className="rotulo">Do forno</p>
            <h2>Três que saem todo dia</h2>
            <p>
              O cardápio completo tem tradicionais, especiais da casa e doces. Estas são as que não faltam.
            </p>
          </div>

          <div className="trinca">
            <figure>
              <Image
                src="/images/fatia.jpg"
                alt="Fatia de pizza levantada, com o queijo derretido esticando"
                width={1536}
                height={1024}
                sizes="(max-width: 900px) 100vw, 360px"
              />
              <figcaption>
                <b>Margherita</b> — tomate, mozzarella de búfala, manjericão e azeite.
              </figcaption>
            </figure>
            <figure>
              <Image
                src="/images/salao.jpg"
                alt="Salão da pizzaria, mesas de madeira e luz baixa"
                width={1536}
                height={1024}
                sizes="(max-width: 900px) 100vw, 360px"
              />
              <figcaption>
                <b>No salão</b> — mesa de madeira, luz baixa, sem televisão no volume máximo.
              </figcaption>
            </figure>
            <figure>
              <Image
                src="/images/equipe.jpg"
                alt="Equipe da pizzaria em frente ao forno"
                width={1536}
                height={1024}
                sizes="(max-width: 900px) 100vw, 360px"
              />
              <figcaption>
                <b>Quem faz</b> — o Marcão e a equipe que está aqui desde o começo.
              </figcaption>
            </figure>
          </div>

          <div style={{ marginTop: 40 }}>
            <Link className="btn btn--brasa btn--grande" href="/cardapio">
              Abrir o cardápio completo
            </Link>
          </div>
        </div>
      </section>

      <section className="secao">
        <div className="container duas-colunas duas-colunas--invertida">
          <div>
            <p className="rotulo">Oito anos</p>
            <h2 style={{ fontSize: "clamp(30px, 4.4vw, 44px)", fontWeight: 800 }}>
              Uma pizzaria de bairro,
              <br />
              feita para o bairro.
            </h2>
            <p className="paragrafo" style={{ marginTop: 18 }}>
              A Fornalha abriu em {negocio.desde} com um forno de tijolo e quatro mesas. Hoje são oito anos,
              três pizzaiolos e a mesma teimosia: nada sai daqui que a gente não comeria.
            </p>
            <div className="numeros">
              <div>
                <div className="numero__valor">8</div>
                <div className="numero__rotulo">anos no bairro</div>
              </div>
              <div>
                <div className="numero__valor">48h</div>
                <div className="numero__rotulo">de fermentação</div>
              </div>
              <div>
                <div className="numero__valor">450°</div>
                <div className="numero__rotulo">no forno a lenha</div>
              </div>
            </div>
          </div>
          <div className="foto-moldura foto-moldura--alta">
            <Image
              src="/images/equipe.jpg"
              alt="Marcão e a equipe da Fornalha em frente ao forno a lenha"
              width={1536}
              height={1024}
              sizes="(max-width: 900px) 100vw, 500px"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
