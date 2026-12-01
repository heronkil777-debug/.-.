import Image from "next/image";
import {
  dataDeHoje,
  linkMapa,
  linkZap,
  lugar,
  lugaresLivres,
  menu,
  naoFaco,
  precoBRL,
  temLugar,
  totalDeLugares,
  peixes,
} from "@/lib/balcao";
import { Sinal } from "./components/Sinal";
import { Reserva } from "./components/Reserva";

export default function Pagina() {
  const ocupados = totalDeLugares - lugaresLivres;

  return (
    <>
      <header className="topo">
        <a className="topo-marca" href="#hoje">
          {lugar.nome}
        </a>
        <div className="topo-dir">
          {dataDeHoje}
          <br />
          {lugar.dias} · {lugar.horario}
        </div>
      </header>

      {/* ------------------------------------------------ capa */}
      <section className="capa" aria-labelledby="capa-titulo">
        <div className="capa-quadro">
          <Image
            src="/images/corte.jpg"
            alt="Mãos cortando um filé de peixe no balcão de madeira clara, com arroz fumegando ao fundo"
            fill
            priority
            sizes="100vw"
            className="capa-foto"
          />
          <div className="capa-sombra" aria-hidden="true" />
        </div>
        <div className="capa-texto">
          <p className="olho">sushi bar · {lugar.capacidade} lugares no balcão</p>
          <h1 className="capa-titulo titulo" id="capa-titulo">
            Balcão <em>6</em>
          </h1>
          <p className="capa-sub">
            Seis lugares na frente do que eu estou fazendo. O peixe é cortado
            quando você senta, o arroz sai quente do forno que eu regulo todo
            dia.
          </p>
          <div className="capa-pe">
            <span>{lugar.dias}</span>
            <span>{lugar.horario}</span>
            <span>{lugar.bairro}</span>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ 1. hoje no balcão */}
      <section className="bloco" id="hoje" aria-labelledby="hoje-titulo">
        <div className="miolo">
          <p className="olho">hoje no balcão</p>
          <h2 className="bloco-titulo titulo" id="hoje-titulo">
            {temLugar
              ? `${lugaresLivres} ${lugaresLivres === 1 ? "lugar livre" : "lugares livres"} esta noite`
              : "Balcão cheio esta noite"}
          </h2>

          <div className="papel">
            <div className="papel-topo">
              <span>comanda do balcão · {dataDeHoje}</span>
              <span>{lugaresLivres} de {totalDeLugares}</span>
            </div>

            <div className="papel-numero">
              <strong>{lugaresLivres}</strong>
              <span>lugares livres</span>
            </div>

            <div className="lugares" aria-hidden="true">
              {Array.from({ length: totalDeLugares }, (_, i) => {
                const ocupado = i < ocupados;
                const ultimo = !ocupado && lugaresLivres <= 2;
                return (
                  <span
                    key={i}
                    className={`lugar-ponto${ocupado ? " lugar-ponto--ocupado" : ""}${
                      ultimo ? " lugar-ponto--ultimo" : ""
                    }`}
                  />
                );
              })}
            </div>

            <p className="papel-nota">
              {temLugar
                ? "Cada turno é de 2 horas. Entrada às 19:00 e a última às 21:30 — depois disso o peixe já foi."
                : "Hoje não tem lugar. Amanhã abre de novo, às 19h."}
            </p>
          </div>

          <div className="acoes">
            <a className="botao" href="#reserva">
              reservar um lugar
            </a>
            <a
              className="botao botao--fantasma"
              href={linkZap("Oi, Tomo. Tem lugar hoje?")}
              target="_blank"
              rel="noopener noreferrer"
            >
              perguntar no zap
            </a>
          </div>

          <figure className="faixa faixa--larga">
            <div className="faixa-quadro">
              <Image
                src="/images/balcao.jpg"
                alt="O balcão de seis lugares, vazio, com a luz quente caindo sobre a madeira"
                width={1536}
                height={1024}
                sizes="(min-width: 721px) 90vw, 92vw"
              />
            </div>
            <figcaption className="faixa-legenda">
              Seis cadeiras. Nenhuma de frente para a televisão.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ------------------------------------------------ 2. menu do dia */}
      <section className="bloco" id="menu" aria-labelledby="menu-titulo">
        <div className="miolo">
          <p className="olho">menu de {dataDeHoje}</p>
          <h2 className="bloco-titulo titulo" id="menu-titulo">
            O que chegou hoje
          </h2>
          <p className="bloco-intro">{peixes.doDia}</p>

          {menu.map((grupo) => (
            <div className="menu-grupo" key={grupo.grupo}>
              <div className="grupo-topo">
                <h3 className="grupo-nome">{grupo.grupo}</h3>
                <p className="grupo-desc">{grupo.descricao}</p>
              </div>

              <ul className="pecas">
                {grupo.pecas.map((peca) => {
                  const acabou = peca.sobraram === 0;
                  const pouco = peca.sobraram > 0 && peca.sobraram <= 3;
                  return (
                    <li
                      className={`peca${acabou ? " peca--acabou" : ""}`}
                      key={peca.nome}
                    >
                      <div className="peca-topo">
                        <span className="peca-nome">{peca.nome}</span>
                        <span className="peca-pontos" aria-hidden="true" />
                        <span className="peca-preco">{precoBRL(peca.preco)}</span>
                      </div>
                      <div className="peca-info">
                        <span className="peca-origem">{peca.origem}</span>
                        <span
                          className={`peca-sobra${
                            acabou
                              ? " peca-sobra--acabou"
                              : pouco
                                ? " peca-sobra--pouco"
                                : ""
                          }`}
                        >
                          {acabou ? "acabou hoje" : `sobraram ${peca.sobraram}`}
                        </span>
                      </div>
                      <p className="peca-nota">{peca.nota}</p>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <p className="menu-pe">
            O menu muda com o peixe. O que está escrito aqui é o de hoje — se
            você chegou depois das 22h, pergunta pelo que ainda tem.
          </p>

          <figure className="faixa faixa--larga">
            <div className="faixa-quadro">
              <Image
                src="/images/pecas.jpg"
                alt="Seis peças de nigiri enfileiradas sobre o balcão de madeira clara"
                width={1536}
                height={1024}
                sizes="(min-width: 721px) 90vw, 92vw"
              />
            </div>
            <figcaption className="faixa-legenda">
              O que sai hoje: seis peças, nenhuma com molho por cima.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ------------------------------------------------ 3. o que eu não faço */}
      <section className="bloco" id="nao-faco" aria-labelledby="nao-titulo">
        <div className="miolo">
          <p className="olho">antes de você pedir</p>
          <h2 className="bloco-titulo titulo" id="nao-titulo">
            O que eu não faço
          </h2>
          <p className="bloco-intro">
            Onze anos cortando peixe ensinam o que não vale a pena. Essa lista
            economiza o seu tempo e o meu.
          </p>

          <ul className="nao-lista">
            {naoFaco.map((item) => (
              <li className="nao-item" key={item.item}>
                <strong>{item.item}</strong>
                <p>{item.razao}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------ 4. reserva */}
      <section className="bloco" id="reserva" aria-labelledby="reserva-titulo">
        <div className="miolo">
          <p className="olho">sem cadastro, sem nome, sem e-mail</p>
          <h2 className="bloco-titulo titulo" id="reserva-titulo">
            Reservar um lugar
          </h2>
          <p className="bloco-intro">
            Escolhe quantas pessoas e a hora. Abre o WhatsApp com a reserva
            escrita — eu respondo confirmando. Se eu não responder em 15
            minutos, é porque estou com a mão no peixe: tenta de novo ou liga.
          </p>
          <p className="status-linha">
            <Sinal />
            <span className="status-dias">
              {lugar.dias}, {lugar.horario}
            </span>
          </p>
          <Reserva />
        </div>
      </section>

      {/* ------------------------------------------------ 6. sobre o balcão */}
      <section className="bloco" id="sobre" aria-labelledby="sobre-titulo">
        <div className="miolo miolo--largo">
          <p className="olho" id="sobre-titulo">
            sobre o balcão
          </p>
          <div className="chapa">
            <div className="chapa-quadro">
              <Image
                src="/images/tomo.jpg"
                alt="Tomo atrás do balcão, olhando o peixe nas mãos, no meio do serviço"
                width={1536}
                height={1024}
                sizes="(min-width: 721px) 32vw, 92vw"
              />
            </div>
            <div>
              <blockquote className="frase">“{lugar.frase}”</blockquote>
              <p className="frase-pe">Tomo · {lugar.nome}</p>
            </div>
          </div>

          <figure className="faixa faixa--larga">
            <div className="faixa-quadro">
              <Image
                src="/images/arroz.jpg"
                alt="Mãos mexendo o arroz quente no balde de madeira, com o vapor subindo"
                width={1536}
                height={1024}
                sizes="(min-width: 721px) 90vw, 92vw"
              />
            </div>
            <figcaption className="faixa-legenda">
              O arroz sai do forno às 18h e é virado na madeira até a hora de abrir.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ------------------------------------------------ 5. contato e endereço */}
      <footer className="rodape" id="contato">
        <div className="miolo">
          <div className="rodape-grade">
            <div className="rodape-bloco">
              <h3>endereço</h3>
              <address>
                {lugar.endereco}
                <br />
                {lugar.bairro} — {lugar.cidade}
                <br />
                <a href={linkMapa} target="_blank" rel="noopener noreferrer">
                  abrir no mapa
                </a>
              </address>
            </div>

            <div className="rodape-bloco">
              <h3>horário</h3>
              <p>
                {lugar.dias}
                <br />
                {lugar.horario}
              </p>
            </div>

            <div className="rodape-bloco">
              <h3>telefone</h3>
              <p>
                <a href={`tel:${lugar.telefone}`} className="nao-quebra">
                  {lugar.telefoneVisivel}
                </a>
              </p>
            </div>

            <div className="rodape-bloco">
              <h3>whatsapp</h3>
              <p>
                <a
                  href={linkZap()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="nao-quebra"
                >
                  {lugar.telefoneVisivel}
                </a>
              </p>
            </div>
          </div>

          <div className="rodape-fim">
            <span>
              {lugar.nome} · {totalDeLugares} lugares · {dataDeHoje}
            </span>
            <a href="#hoje">voltar ao topo</a>
          </div>
        </div>
      </footer>

      {/* ------------------------------------------------ barra do celular */}
      <div className="barra">
        <div className="barra-info">
          {temLugar ? (
            <>
              <strong>
                {lugaresLivres} {lugaresLivres === 1 ? "lugar livre" : "lugares livres"}
              </strong>
              hoje, {lugar.horario}
            </>
          ) : (
            <>
              <strong>balcão cheio</strong>
              amanhã às 19h
            </>
          )}
        </div>
        {temLugar ? (
          <a className="botao" href="#reserva">
            reservar
          </a>
        ) : (
          <a
            className="botao botao--fantasma"
            href={linkZap("Oi, Tomo. Me avisa quando abrir lugar?")}
            target="_blank"
            rel="noopener noreferrer"
          >
            me avisa
          </a>
        )}
      </div>
    </>
  );
}
