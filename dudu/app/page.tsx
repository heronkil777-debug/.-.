import Image from "next/image";
import BrasaEntrada from "./components/BrasaEntrada";
import Cardapio from "./components/Cardapio";
import Fidelidade from "./components/Fidelidade";
import { banco, type FaseFesta, type Item, type Promo } from "@/lib/banco";
import { diasParaFesta, faseDeHoje } from "@/lib/festa";
import { cardapioReserva, festasReserva, promosReserva } from "@/lib/reserva";
import {
  casa,
  diaDeHoje,
  linkZap,
  nomesDia,
  precoBRL,
  selosCurtidos,
} from "@/lib/loja";

export const revalidate = 60;

function abertoAgora() {
  const agora = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const dia = agora.getDay();
  const h = agora.getHours() + agora.getMinutes() / 60;
  if (dia === 1) return { aberto: false, texto: "fechado hoje — volta terça" };
  const fim = dia === 5 || dia === 6 ? 24 : 23;
  if (h >= 18 && h < fim) return { aberto: true, texto: "aberto agora" };
  if (h < 18) return { aberto: false, texto: "abre hoje às 18h" };
  return { aberto: false, texto: "fechado — abre amanhã às 18h" };
}

export default async function Home() {
  // Cada consulta falha sozinha: se o cardápio cair, a promoção e o combo
  // continuam na tela. Nada de Promise.all derrubando a página inteira.
  let itens: Item[] = cardapioReserva;
  let promos: Promo[] = promosReserva;
  let fases: FaseFesta[] = festasReserva;

  const cardapio = await banco.cardapio().catch(() => null);
  if (cardapio?.length) itens = cardapio;

  const promosBanco = await banco.promos().catch(() => null);
  if (promosBanco?.length) promos = promosBanco;

  const festaBanco = await banco.festa().catch(() => null);
  if (festaBanco?.length) fases = festaBanco;

  const hoje = diaDeHoje();
  const promo = promos.find((p) => p.dia === hoje && p.ativo) ?? null;
  const situacao = abertoAgora();
  const diasFesta = diasParaFesta();
  const fase = faseDeHoje(fases, diasFesta);
  const maisBarato = itens.filter((i) => i.ativo).reduce((m, i) => Math.min(m, i.preco), Infinity);

  return (
    <>
      <BrasaEntrada />

      <header className="topo">
        <div className="faixa topo-linha">
          <a className="marca" href="#topo">
            <span className="marca-brasa" aria-hidden="true" />
            <span className="marca-nome">
              Hambúrguer do Du
              <small>desde {casa.desde}</small>
            </span>
          </a>
          <nav className="topo-menu" aria-label="Seções">
            <a href="#cardapio">cardápio</a>
            <a href="#promocao">promoção</a>
            <a href="#fidelidade">fidelidade</a>
            <a href="#onde">onde fica</a>
          </nav>
          <span className="situacao" data-aberto={situacao.aberto ? "sim" : "nao"}>
            <i aria-hidden="true" />
            {situacao.texto}
          </span>
        </div>
      </header>

      {/* ------------------------------------------------------------ capa */}
      <section className="capa" id="topo">
        <div className="capa-foto">
          <Image
            src="/images/capa.jpg"
            alt="Hambúrguer na grelha sobre a brasa"
            fill
            priority
            sizes="100vw"
          />
        </div>
        <div className="faixa">
          <div className="capa-texto">
            <span className="olho">hamburgueria de bairro · {casa.endereco.bairro}</span>
            <h1>
              Chapa quente, <em>preço honesto</em> e entrega no bairro.
            </h1>
            <p>
              Dois anos fazendo hambúrguer na hora, com carne de verdade e pão que não desmancha.
              Pedido pelo WhatsApp, sem taxa de aplicativo comendo o seu lanche.
            </p>
            <div className="capa-botoes">
              <a className="botao botao-brasa" href="#cardapio">
                ver o cardápio
              </a>
              <a className="botao botao-vazio" href={linkZap("Oi, Du! Vim pelo site e queria fazer um pedido.")}>
                pedir no whatsapp
              </a>
            </div>
            <div className="capa-pes">
              <span>entrega em {casa.entrega.raio}</span>
              <span>{casa.entrega.tempo}</span>
              <span>pix, cartão e dinheiro</span>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ fatos */}
      <div className="fatos">
        <div className="faixa fatos-linha">
          {selosCurtidos.map((s) => (
            <span className="fato" key={s}>
              <b aria-hidden="true">—</b> {s}
            </span>
          ))}
        </div>
      </div>

      {/* ------------------------------------------------------------ combo de aniversário */}
      {fase && (
        <section className="festa" id="aniversario">
          <div className="faixa festa-linha">
            <div className="festa-texto">
              <span className="festa-rotulo">
                <span className="festa-vela" aria-hidden="true" />
                aniversário de 2 anos · faltam {diasFesta} {diasFesta === 1 ? "dia" : "dias"}
              </span>
              <h2>{fase.titulo}</h2>
              <p>{fase.descricao}</p>
            </div>
            <div className="festa-acoes">
              {fase.preco_por ? (
                <div className="festa-preco">
                  {fase.preco_de ? <s>{precoBRL(fase.preco_de)}</s> : null}
                  <strong>{precoBRL(fase.preco_por)}</strong>
                  <small>só até o dia 10</small>
                </div>
              ) : null}
              <a className="botao botao-brasa" href="#cardapio">
                pedir o combo
              </a>
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ promo do dia */}
      {promo && (
        <section className="promo" id="promocao">
          <div className="faixa promo-linha">
            <div>
              <span className="promo-rotulo">
                promoção de hoje · {nomesDia[promo.dia]}
              </span>
              <h2>{promo.titulo}</h2>
              <p>{promo.descricao}</p>
            </div>
            <div className="promo-acoes">
              {promo.preco_por ? (
                <div className="promo-preco">
                  {promo.preco_de ? <s>{precoBRL(promo.preco_de)}</s> : null}
                  <strong>{precoBRL(promo.preco_por)}</strong>
                </div>
              ) : null}
              <a className="botao botao-creme" href="#cardapio">
                pedir a promoção
              </a>
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ cardápio */}
      <section className="secao" id="cardapio">
        <div className="faixa">
          <div className="secao-cabeca">
            <div>
              <span className="olho">cardápio completo</span>
              <h2>Escolhe, monta o pedido e manda no zap</h2>
            </div>
            <p>
              Foto de cada lanche, preço na cara e nada de letra miúda.{" "}
              {Number.isFinite(maisBarato) ? `Tem coisa a partir de ${precoBRL(maisBarato)}.` : ""}
            </p>
          </div>

          {itens.length === 0 ? (
            <div className="aviso aviso-erro">
              Não consegui carregar o cardápio agora. Chama no WhatsApp que eu mando a foto do
              cardápio do dia.
            </div>
          ) : (
            <Cardapio itens={itens} promo={promo} />
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------ fidelidade */}
      <section className="secao" id="fidelidade" style={{ paddingTop: 0 }}>
        <div className="faixa">
          <Fidelidade />
        </div>
      </section>

      {/* ------------------------------------------------------------ onde fica */}
      <section className="secao" id="onde">
        <div className="faixa">
          <div className="secao-cabeca">
            <div>
              <span className="olho">onde fica</span>
              <h2>Fica a duas quadras de onde você já passa</h2>
            </div>
            <p>
              Balcão pra retirar, mesa na calçada e entrega de moto no {casa.endereco.bairro} e
              arredores.
            </p>
          </div>

          <div className="mapa-grade">
            <div className="mapa-quadro">
              <div className="mapa-falha">
                <span className="olho">o mapa carrega aqui</span>
                <strong>
                  {casa.endereco.rua} — {casa.endereco.bairro}
                </strong>
                <p>
                  Se o mapa não abrir no seu celular, o botão ao lado te leva direto pro Google Maps.
                </p>
                <a className="botao botao-vazio" href={casa.mapa} target="_blank" rel="noopener noreferrer">
                  abrir no google maps
                </a>
              </div>
              <iframe
                title={`Mapa do ${casa.nome}`}
                src={casa.embed}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="ficha">
              <h3>{casa.nome}</h3>
              <p className="ficha-end">
                {casa.endereco.rua}
                <br />
                {casa.endereco.bairro} · {casa.endereco.cidade} — {casa.endereco.uf}
                <br />
                CEP {casa.endereco.cep}
              </p>

              <div className="ficha-horarios">
                {casa.horarios.map((h) => (
                  <div key={h.dia} data-fechado={h.hora === "fechado" ? "sim" : "nao"}>
                    <span>{h.dia}</span>
                    <b>{h.hora}</b>
                  </div>
                ))}
              </div>

              <p className="ficha-pagamento">
                Pagamento: {casa.pagamento}
                <br />
                Entrega: {precoBRL(casa.entrega.taxa)} em {casa.entrega.raio} · grátis acima de{" "}
                {precoBRL(6000)}
                <br />
                Pedido mínimo: {precoBRL(casa.entrega.minimo)}
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                <a
                  className="botao botao-brasa"
                  href={casa.mapa}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  abrir no mapa
                </a>
                <a className="botao botao-vazio" href={`tel:+${casa.zap}`}>
                  ligar
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ fecho */}
      <section className="fecho">
        <div className="faixa">
          <span className="olho" style={{ justifyContent: "center" }}>
            {situacao.aberto ? "a chapa está quente" : situacao.texto}
          </span>
          <h2>Pedido pelo site, sem pagar taxa de aplicativo.</h2>
          <p>
            Você monta o pedido aqui, eu recebo no WhatsApp e a moto sai com o lanche quente. Simples
            assim.
          </p>
          <div className="fecho-botoes">
            <a className="botao botao-brasa" href="#cardapio">
              montar meu pedido
            </a>
            <a
              className="botao botao-vazio"
              href={linkZap("Oi, Du! Vim pelo site e queria fazer um pedido.")}
            >
              falar no whatsapp
            </a>
          </div>
        </div>
      </section>

      <footer className="rodape">
        <div className="faixa rodape-linha">
          <span>
            {casa.nome} · {casa.endereco.rua}, {casa.endereco.bairro} · desde {casa.desde}
          </span>
          <span style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <a href={`https://wa.me/${casa.zap}`} target="_blank" rel="noopener noreferrer">
              {casa.zapExibido}
            </a>
            <a href="#cardapio">cardápio</a>
            <a href="#fidelidade">fidelidade</a>
            <a href="/painel">painel do Du</a>
          </span>
        </div>
      </footer>
    </>
  );
}
