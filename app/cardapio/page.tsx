import type { Metadata } from "next";
import Link from "next/link";

import { cardapio, linkWhatsApp, precoBRL } from "@/lib/dados";

export const metadata: Metadata = {
  title: "Cardápio",
  description:
    "Cardápio da Fornalha: pizzas tradicionais, especiais da casa, doces e bebidas, com ingredientes e preços.",
};

export default async function PaginaCardapio({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  const { categoria } = await searchParams;
  // A categoria viva na URL permite mandar "cardapio?categoria=doces" no zap.
  const ativa = cardapio.some((g) => g.id === categoria) ? categoria : "tudo";
  const grupos = ativa === "tudo" ? cardapio : cardapio.filter((g) => g.id === ativa);

  return (
    <main>
      <section className="secao" style={{ paddingBottom: 34 }}>
        <div className="container">
          <p className="rotulo">Cardápio</p>
          <h1 style={{ fontSize: "clamp(34px, 5.5vw, 54px)", fontWeight: 800, marginBottom: 14 }}>
            O que sai do forno
          </h1>
          <p style={{ color: "var(--farinha-fraca)", maxWidth: "56ch", margin: 0 }}>
            Todas as pizzas são individuais e abertas na mão. Temos massa integral e sem glúten sob encomenda
            — avise no pedido. Aceitamos retirada, salão e delivery no bairro.
          </p>
        </div>
      </section>

      <section style={{ paddingBottom: 90 }}>
        <div className="container">
          <p className="aviso-celular">
            <strong>Pedir pelo celular:</strong> manda um oi no WhatsApp com o número das pizzas que você
            quer. Respondemos com o valor e o tempo — sem cadastro, sem app.
          </p>

          <nav className="abas" aria-label="Categorias do cardápio">
            <Link href="/cardapio" aria-current={ativa === "tudo" ? "true" : undefined}>
              Tudo
            </Link>
            {cardapio.map((grupo) => (
              <Link
                key={grupo.id}
                href={`/cardapio?categoria=${grupo.id}`}
                aria-current={ativa === grupo.id ? "true" : undefined}
              >
                {grupo.titulo}
              </Link>
            ))}
          </nav>

          {grupos.map((grupo) => (
            <section key={grupo.id} className="grupo-prato" id={grupo.id}>
              <h2>{grupo.titulo}</h2>
              <p className="grupo-prato__nota">{grupo.nota}</p>
              <ul className="pratos">
                {grupo.pratos.map((prato) => (
                  <li className="prato" key={prato.nome}>
                    <span className="prato__nome">
                      {prato.nome}
                      {prato.destaque && <span className="prato__marca">sai todo dia</span>}
                    </span>
                    <span className="prato__preco">{precoBRL(prato.preco)}</span>
                    <p className="prato__ingredientes">{prato.ingredientes}</p>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <div className="rodape-cardapio">
            <p>
              <strong>Massa integral ou sem glúten:</strong> sob encomenda, avise no pedido com 2 horas de
              antecedência.
            </p>
            <p>
              <strong>Delivery:</strong> apenas no bairro, taxa de R$ 6. Tempo médio de 40 a 50 minutos.
            </p>
            <p>Não cobramos taxa de serviço no salão.</p>
            <p style={{ marginTop: 14 }}>
              <a
                className="btn btn--brasa"
                href={linkWhatsApp("Oi, vim pelo site e queria fazer um pedido 🍕")}
                target="_blank"
                rel="noopener"
              >
                Pedir no WhatsApp
              </a>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
