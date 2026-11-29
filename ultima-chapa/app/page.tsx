import Image from "next/image";
import {
  abreAs,
  burger,
  dataDaNoite,
  ingredientes,
  lugar,
  linkMapa,
  linkZap,
  noFim,
  precoBRL,
  restam,
  temHoje,
} from "@/lib/noite";
import { Sinal } from "./components/Sinal";
import { Montagem } from "./components/Montagem";
import { Pedido } from "./components/Pedido";
import { IconeZap } from "./components/IconeZap";

export default function Pagina() {
  return (
    <>
      <header className="topo">
        <a className="topo-marca" href="#comanda">
          Última Chapa
        </a>
        <div className="topo-dir">
          <span>{dataDaNoite}</span>
        </div>
      </header>

      {/* ------------------------------------------------ capa */}
      <section className="capa" aria-labelledby="capa-titulo">
        <div className="capa-quadro">
          <Image
            src="/images/capa.jpg"
            alt="Burger pronto em cima do papel encerado no passe da cozinha, com a comanda escrita à mão presa por um clipe de metal ao lado"
            fill
            priority
            sizes="100vw"
            className="capa-foto"
          />
          <div className="capa-sombra" aria-hidden="true" />
        </div>
        <div className="capa-texto">
          <div>
            <div className="capa-rotulo">
              <p className="olho">burger da noite · lote limitado</p>
              <Sinal />
            </div>
            <h1 className="capa-titulo anotacao" id="capa-titulo">
              Última <em>Chapa</em>
            </h1>
            <p className="capa-sub">
              Quinta a domingo. Um burger por noite,{" "}
              {restam > 0 ? `lote de ${restam}` : "lote que acaba"} — quando o
              papel do passe fica vazio, acabou.
            </p>
            <div className="capa-pe">
              <span>chapa acesa {abreAs}</span>
              <span>somente retirada</span>
              <span>{lugar.endereco.split("—")[1]?.trim() ?? "Centro"}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ 1. comanda */}
      <section className="miolo-secao comanda-area" id="comanda" aria-labelledby="comanda-titulo">
        <div className="miolo">
          <div className="comanda">
            <div className="comanda-topo">
              <span>comanda · {dataDaNoite}</span>
              <span>nº {String(Math.max(1, 60 - restam)).padStart(3, "0")}</span>
            </div>

            <h2 className="comanda-nome anotacao" id="comanda-titulo">
              {burger.nome}
            </h2>
            <p className="comanda-corpo">{burger.resumo}</p>

            <div className="comanda-linha">
              <div className="comanda-preco">
                <small>o burger</small>
                {precoBRL(burger.preco)}
              </div>
              <div className="comanda-quando">
                chapa acende
                <strong>{abreAs}</strong>
              </div>
            </div>

            {temHoje && noFim && (
              <p className="ultimas">
                <strong>Lote quase no fim:</strong> restam {restam}.
              </p>
            )}
            {!temHoje && (
              <p className="ultimas" style={{ background: "rgba(32,32,30,.08)" }}>
                <strong>Esse já foi.</strong> A próxima comanda sai na quinta.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ os ingredientes */}
      <section className="miolo-secao" aria-labelledby="ingredientes-titulo">
        <div className="miolo miolo--largo">
          <p className="olho">o que entrou hoje</p>
          <h2 className="anotacao" id="ingredientes-titulo" style={{ fontSize: "clamp(1.9rem, 7.5vw, 2.6rem)", margin: "0 0 .3rem" }}>
            Tudo isso é feito aqui
          </h2>

          <div className="ingredientes">
            {ingredientes.map((ing, i) => (
              <figure
                className={`ingrediente${i === 0 ? " ingrediente--destaque" : ""}`}
                key={ing.nome}
              >
                <div className="ingrediente-quadro">
                  <Image
                    src={ing.foto}
                    alt={ing.alt}
                    width={1536}
                    height={1024}
                    sizes={i === 0 ? "(min-width: 721px) 45vw, 92vw" : "(min-width: 721px) 22vw, 44vw"}
                  />
                </div>
                <figcaption>
                  <span className="ingrediente-nome">{ing.nome}</span>
                  <span className="ingrediente-linha">{ing.linha}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ 2. montagem */}
      <section className="miolo-secao" aria-labelledby="montagem-titulo">
        <div className="miolo">
          <p className="olho">de cima pra baixo</p>
          <h2
            className="anotacao"
            id="montagem-titulo"
            style={{ fontSize: "clamp(1.9rem, 7.5vw, 2.6rem)", margin: "0 0 .4rem" }}
          >
            Como esse burger é montado
          </h2>
          <p style={{ margin: 0, color: "rgba(241,230,208,.7)", maxWidth: "48ch" }}>
            Sete camadas, nessa ordem. Toca numa pra eu explicar por que ela
            está aí.
          </p>
          <Montagem />
        </div>
      </section>

      {/* ------------------------------------------------ 3. pedir */}
      <section className="miolo-secao" aria-labelledby="pedir-titulo">
        <div className="miolo">
          <p className="olho">
            {temHoje ? `restam ${restam} nesta noite` : "lote encerrado"}
          </p>
          <h2
            className="anotacao"
            id="pedir-titulo"
            style={{ fontSize: "clamp(1.9rem, 7.5vw, 2.6rem)", margin: "0 0 1.2rem" }}
          >
            {temHoje ? "Pedir antes de acabar" : "Acabou por hoje"}
          </h2>
          <Pedido />
        </div>

        {/* retrato do Léo, dentro da mesma seção — sem virar "nossa história" */}
        <div className="miolo">
          <div className="chapa">
            <div className="chapa-quadro">
              <Image
                src="/images/leo.jpg"
                alt="Léo na chapa, suado, durante o serviço"
                width={1534}
                height={1025}
                sizes="(min-width: 721px) 30vw, 92vw"
              />
            </div>
            <div className="chapa-texto">
              <p>
                Sou o Léo. Seis anos de cozinha, dois com o meu próprio nome na
                porta. Faço tudo na chapa: o burger, a cebola, o molho. Se der
                errado numa noite, é comigo — me chama no zap que a gente
                resolve.
              </p>
              <p className="chapa-assina">
                Léo
                <span>chef · última chapa</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ rodapé */}
      <footer className="rodape" id="rodape">
        <div className="miolo">
          <div className="rodape-grade">
            <div className="rodape-bloco">
              <h3>onde</h3>
              <address>
                {lugar.endereco}
                <br />
                {lugar.cidade}
                <br />
                <a href={linkMapa} target="_blank" rel="noopener noreferrer">
                  abrir no mapa
                </a>
              </address>
            </div>

            <div className="rodape-bloco">
              <h3>quando</h3>
              <p>
                {lugar.dias}
                <br />
                {lugar.horario}
              </p>
            </div>

            <div className="rodape-bloco">
              <h3>como</h3>
              <ul className="rodape-lista">
                {lugar.comoFunciona.map((linha) => (
                  <li key={linha}>{linha}</li>
                ))}
              </ul>
            </div>

            <div className="rodape-bloco">
              <h3>falar com o léo</h3>
              <p>
                <a href={linkZap()} target="_blank" rel="noopener noreferrer">
                  whatsapp <span className="nao-quebra">{lugar.whatsappVisivel}</span>
                </a>
                <br />
                <a
                  href={lugar.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {lugar.instagram}
                </a>
              </p>
            </div>
          </div>

          <div className="rodape-fim">
            <span>{lugar.nome} · {dataDaNoite}</span>
            <a href="#comanda">voltar pra comanda</a>
          </div>
        </div>
      </footer>

      {/* ------------------------------------------------ barra do celular */}
      <div className="barra">
        <div className="barra-info">
          {temHoje ? (
            <>
              <strong>restam {restam}</strong>
              chapa {abreAs}
            </>
          ) : (
            <>
              <strong>encerrado</strong>
              volta na quinta
            </>
          )}
        </div>
        {temHoje ? (
          <a href="#pedir-titulo">
            <IconeZap tamanho={16} /> pedir
          </a>
        ) : (
          <a className="barra-acabou" href={linkZap("Oi, Léo. Me avisa quando abrir de novo?")} target="_blank" rel="noopener noreferrer">
            me avisa
          </a>
        )}
      </div>
    </>
  );
}
