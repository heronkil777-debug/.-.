import Image from "next/image";

import {
  acabaram,
  brasa,
  casa,
  cortes,
  levas,
  linkMapa,
  linkZap,
  porcoes,
  precoBRL,
  regras,
  temBrasa,
} from "@/lib/brasa";

import { Pedido } from "./components/Pedido";

export default function Pagina() {
  return (
    <>
      {!temBrasa && (
        <p className="aviso">
          <strong>acabou a carne</strong> — a próxima leva sai às{" "}
          {brasa.proximaLeva}
        </p>
      )}

      <header className="topo">
        <a className="topo-marca" href="#hoje">
          {casa.nome}
        </a>
        <div className="topo-dir">
          {casa.dias}
          <br />
          {casa.horario}
        </div>
      </header>

      {/* ---------------------------------------------------- capa */}
      <section className="capa" aria-labelledby="capa-titulo">
        <div className="capa-quadro">
          <Image
            src="/images/grelha.jpg"
            alt="Costela de um quilo na grelha de ferro fundido, gordura pingando na brasa e fumaça subindo"
            fill
            priority
            sizes="100vw"
            style={{ objectFit: "cover" }}
          />
          <div className="capa-sombra" aria-hidden="true" />
        </div>

        <div className="capa-texto">
          <p className="olho">{casa.tipo} · Presidente Prudente</p>
          <h1 className="capa-marca titulo" id="capa-titulo">
            <span>Brasa</span>
            <span>
              <em>Crua</em>
            </span>
          </h1>
          <p className="capa-chamada">{casa.chamada}</p>
          <div className="capa-pe">
            <span>{casa.dias}</span>
            <span>{casa.horario}</span>
            <span>{casa.horarioNota}</span>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------- 1. hoje na brasa */}
      <section className="bloco" id="hoje" aria-labelledby="hoje-titulo">
        <div className="miolo">
          <p className="olho">hoje na brasa</p>
          <h2 className="bloco-titulo titulo" id="hoje-titulo">
            O que está na grelha
          </h2>
          <div className="brasa">
            <p className="bloco-intro" style={{ marginBottom: 0 }}>
              Cada corte sai da grelha uma vez só. Quando acaba, acaba — não tem
              segunda tentativa.
            </p>
            <span className={`selo${temBrasa ? "" : " selo--frio"}`}>
              {temBrasa ? "brasa acesa" : "brasa apagada"}
            </span>
          </div>

          <div className="quadro">
            <div className="quadro-topo">
              <span>próximas saídas · {brasa.dia}</span>
              <span>atualizado {brasa.atualizado}</span>
            </div>

            {levas.map((leva) => {
              const acabou = leva.estado === "acabou";
              const saindo = leva.estado === "saindo";
              return (
                <div
                  className={`leva${acabou ? " leva--acabou" : ""}${saindo ? " leva--saindo" : ""}`}
                  key={`${leva.corte}-${leva.sai}`}
                >
                  <div className="leva-nome">
                    {leva.corte}
                    <span
                      style={{
                        display: "block",
                        fontFamily: "var(--fonte-texto)",
                        fontSize: "0.78rem",
                        fontWeight: 400,
                        letterSpacing: 0,
                        textTransform: "none",
                        color: "var(--guardanapo-fraco)",
                        marginTop: "0.1rem",
                      }}
                    >
                      {leva.peso}
                    </span>
                  </div>
                  <div className="leva-sai num">
                    {acabou ? "acabou" : leva.sai}
                    <small>{acabou ? "fora do fogo" : saindo ? "saindo agora" : "sai da brasa"}</small>
                  </div>
                  <div className="leva-info">
                    no fogo desde <b>{leva.desde}</b> · ponto: <b>{leva.ponto}</b>
                  </div>
                </div>
              );
            })}

            <div className="quadro-pe">
              <span>Atualizado na mão pelo Dedé, na beira da grelha.</span>
              <span>{casa.horarioNota}</span>
            </div>
          </div>

          {acabaram.length > 0 && (
            <ul className="acabou-lista">
              {acabaram.map((a) => (
                <li key={a.corte}>
                  <span>
                    <b>{a.corte}</b> acabou às {a.hora}
                  </span>
                  <span>volta {a.volta}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="acoes">
            <a className="botao" href="#pedido">
              pedir antecipado
            </a>
            <a
              className="botao botao--fantasma"
              href={linkZap("Oi, Dedé. Tem carne na brasa agora?")}
              target="_blank"
              rel="noopener noreferrer"
            >
              perguntar no zap
            </a>
          </div>

          <figure className="faixa faixa--larga">
            <div className="faixa-quadro">
              <Image
                src="/images/quintal.jpg"
                alt="Os três fogareiros de tijolo no quintal, com a grelha de ferro e o exaustor ao fundo"
                width={1400}
                height={933}
                sizes="(min-width: 900px) 90vw, 92vw"
              />
            </div>
            <figcaption className="faixa-legenda">
              Três fogareiros de tijolo, levantados por mim. Exaustor no fundo pra
              não incomodar a vizinhança.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------------------------------------------------- 2. cortes */}
      <section className="bloco" id="cortes" aria-labelledby="cortes-titulo">
        <div className="miolo">
          <p className="olho">cortes</p>
          <h2 className="bloco-titulo titulo" id="cortes-titulo">
            O que sai da grelha
          </h2>
          <p className="bloco-intro">
            Preço por peso, sem arredondamento. O que estiver escrito é o que você
            paga — não tem taxa de mesa, não tem couvert.
          </p>

          {cortes.map((corte) => (
            <article className="corte" key={corte.id}>
              <div className="corte-cabeca">
                <h3 className="corte-nome">{corte.nome}</h3>
                {corte.porKg && (
                  <span className="corte-kg">{precoBRL(corte.porKg)} / kg</span>
                )}
              </div>
              <p className="corte-texto">{corte.texto}</p>
              <ul className="pesos">
                {corte.opcoes.map((o) => (
                  <li className="peso" key={o.rotulo}>
                    <span className="peso-p">{o.rotulo}</span>
                    <span className="peso-preco num">{precoBRL(o.centavos)}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}

          <figure className="faixa faixa--larga">
            <div className="faixa-quadro">
              <Image
                src="/images/picanha.jpg"
                alt="Picanha na tábua de madeira, capa de gordura crocante e miolo rosado, com sal grosso em volta"
                width={1400}
                height={933}
                sizes="(min-width: 900px) 90vw, 92vw"
              />
            </div>
            <figcaption className="faixa-legenda">
              Picanha ao ponto: miolo rosado, gordura crocante. Não muda.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------------------------------------------------- 3. porções */}
      <section className="bloco" id="porcoes" aria-labelledby="porcoes-titulo">
        <div className="miolo">
          <p className="olho">porções de quintal</p>
          <h2 className="bloco-titulo titulo" id="porcoes-titulo">
            Pra acompanhar
          </h2>
          <p className="bloco-intro">
            Feitas aqui, no dia. Porção por peso, sem mistério.
          </p>

          <ul className="porcoes">
            {porcoes.map((p) => (
              <li className="porcao" key={p.nome}>
                <span className="porcao-nome">
                  {p.nome}
                  <span
                    style={{
                      display: "block",
                      fontFamily: "var(--fonte-texto)",
                      fontSize: "0.8rem",
                      fontWeight: 400,
                      letterSpacing: 0,
                      textTransform: "none",
                      color: "var(--guardanapo-fraco)",
                    }}
                  >
                    {p.peso}
                  </span>
                </span>
                <span className="porcao-preco num">{precoBRL(p.centavos)}</span>
                <span className="porcao-nota">{p.nota}</span>
              </li>
            ))}
          </ul>

          <figure className="faixa faixa--larga">
            <div className="faixa-quadro">
              <Image
                src="/images/porcoes.jpg"
                alt="Farofa de bacon, vinagrete de tomate sem pele, pão de alho e arroz de forno em tigelas de cerâmica"
                width={1400}
                height={933}
                sizes="(min-width: 900px) 90vw, 92vw"
              />
            </div>
            <figcaption className="faixa-legenda">
              Farofa, vinagrete, pão de alho de 24 horas e arroz de forno.
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------------------------------------------------- 4. pedido antecipado */}
      <section className="bloco" id="pedido" aria-labelledby="pedido-titulo">
        <div className="miolo">
          <p className="olho">pedido antecipado</p>
          <h2 className="bloco-titulo titulo" id="pedido-titulo">
            Separar a tua peça
          </h2>
          <p className="bloco-intro">
            Escolhe o corte, o peso e a hora de retirada. Prazo mínimo de 1 hora
            antes. Sem cadastro: só nome e telefone.
          </p>
          <Pedido />
        </div>
      </section>

      {/* ---------------------------------------------------- 5. regras da casa */}
      <section className="bloco" id="regras" aria-labelledby="regras-titulo">
        <div className="miolo">
          <p className="olho">regras da casa</p>
          <h2 className="bloco-titulo titulo" id="regras-titulo">
            Sem rodeio
          </h2>

          <p className="regras-abertura">
            {regras.abertura.map((linha) => (
              <span key={linha}>{linha}</span>
            ))}
          </p>

          <p className="bloco-intro">
            Não é pra ser grosso. É que carne é caro e o meu nome está na grelha.
          </p>

          <ol className="regras">
            {regras.itens.map((r, i) => (
              <li className="regra" key={r.titulo}>
                <span className="regra-num">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="regra-titulo">{r.titulo}</h3>
                <p className="regra-texto">{r.texto}</p>
              </li>
            ))}
          </ol>

          <p
            className="regras-abertura"
            style={{ marginTop: "1.6rem", fontSize: "clamp(1.15rem, 4.2vw, 1.35rem)" }}
          >
            <span>{casa.frase}</span>
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------- 6. onde estamos */}
      <footer className="rodape" id="onde">
        <div className="miolo">
          <p className="olho">onde estamos</p>
          <h2 className="bloco-titulo titulo" style={{ marginBottom: "1.3rem" }}>
            Quintal aberto
          </h2>

          <div className="rodape-grade">
            <div className="rodape-bloco">
              <h3>endereço</h3>
              <address>
                {casa.endereco}
                <br />
                {casa.bairro}
                <br />
                {casa.cidade} — {casa.estado}
                <br />
                <a href={linkMapa()} target="_blank" rel="noopener noreferrer">
                  abrir no mapa
                </a>
              </address>
            </div>

            <div className="rodape-bloco">
              <h3>horário</h3>
              <p>
                {casa.dias}
                <br />
                {casa.horario}
                <br />
                {casa.horarioNota}
              </p>
            </div>

            <div className="rodape-bloco">
              <h3>telefone</h3>
              <p>
                <a href={`tel:+55${casa.zap.slice(2)}`}>{casa.telefone}</a>
              </p>
            </div>

            <div className="rodape-bloco">
              <h3>whatsapp</h3>
              <p>
                <a
                  href={linkZap("Oi, Dedé. Queria falar sobre a brasa.")}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {casa.telefone}
                </a>
              </p>
            </div>
          </div>

          <div className="rodape-notas">
            <p style={{ margin: 0 }}>{casa.estacionamento}</p>
            <p style={{ margin: 0 }}>{casa.entrega}</p>
          </div>

          <div className="rodape-fim">
            <span>
              {casa.nome} · {brasa.dia} · atualizado {brasa.atualizado}
            </span>
            <a href="#hoje">voltar ao topo</a>
          </div>
        </div>
      </footer>

      {/* ---------------------------------------------------- barra do celular */}
      <div className="barra">
        <div className="barra-info">
          {temBrasa ? (
            <>
              <strong>brasa acesa</strong>
              {casa.horario} · {casa.horarioNota}
            </>
          ) : (
            <>
              <strong>acabou a carne</strong>
              próxima leva {brasa.proximaLeva}
            </>
          )}
        </div>
        {temBrasa ? (
          <a className="botao" href="#pedido">
            pedir
          </a>
        ) : (
          <a
            className="botao botao--fantasma"
            href={linkZap("Oi, Dedé. Me avisa quando sair a próxima leva?")}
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
