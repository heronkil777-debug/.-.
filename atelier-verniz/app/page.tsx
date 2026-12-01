import Image from "next/image";
import Link from "next/link";

import { Agendar } from "./components/Agendar";
import {
  casa,
  linkMapa,
  linkZap,
  precoBRL,
  processo,
  servicos,
} from "@/lib/estudio";

export default function Pagina() {
  const menorPreco = Math.min(...servicos.map((s) => s.desde));

  return (
    <>
      <header className="topo">
        <Link className="topo-marca" href="/">
          Atelier <span>Verniz</span>
        </Link>
        <nav className="topo-nav" aria-label="Seções">
          <a href="#servicos">serviços</a>
          <a href="#agendar">agendar</a>
          <Link href="/processo">processo</Link>
        </nav>
        <a className="topo-tel" href={`tel:+55${casa.zap.slice(2)}`}>
          {casa.telefone}
        </a>
      </header>

      {/* -------------------------------------------------- capa */}
      <section className="capa" aria-labelledby="capa-titulo">
        <div className="capa-quadro">
          <Image
            src="/images/capa.jpg"
            alt="Porta de um esportivo escuro com a pintura espelhando as luzes do galpão"
            fill
            priority
            sizes="100vw"
            style={{ objectFit: "cover" }}
          />
        </div>

        <div className="capa-texto">
          <p className="olho">estética automotiva · {casa.cidade}</p>
          <h1 className="capa-titulo" id="capa-titulo">
            Polimento, cerâmica
            <br />e interior. <em>Com preço.</em>
          </h1>
          <p className="capa-chamada">{casa.chamada}</p>
          <div className="capa-pe">
            <span>{casa.baias} baias</span>
            <span>{casa.carrosPorDia} carro por dia</span>
            <span>{casa.dias}</span>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------- fatos */}
      <div className="fatos">
        <div className="fato">
          <div className="fato-valor num">{precoBRL(menorPreco)}</div>
          <div className="fato-rotulo">serviço mais barato</div>
        </div>
        <div className="fato">
          <div className="fato-valor num">1 a 3 dias</div>
          <div className="fato-rotulo">prazo de cada serviço</div>
        </div>
        <div className="fato">
          <div className="fato-valor num">{casa.baias}</div>
          <div className="fato-rotulo">baias, um carro por baia</div>
        </div>
        <div className="fato">
          <div className="fato-valor num">{casa.anos} anos</div>
          <div className="fato-rotulo">de bancada</div>
        </div>
      </div>

      {/* -------------------------------------------------- serviços */}
      <section className="bloco" id="servicos" aria-labelledby="servicos-titulo">
        <div className="miolo miolo--largo">
          <p className="olho">serviços</p>
          <h2 className="titulo-bloco" id="servicos-titulo">
            Três serviços, preço inicial e prazo na mesa
          </h2>
          <p className="intro">
            O valor abaixo é o piso de cada serviço, para um carro de porte médio
            em estado normal. SUV grande, pintura opaca ou interior muito castigado
            custam mais — mas o valor fechado você recebe antes de deixar o carro.
          </p>

          {servicos.map((s) => (
            <article className="servico" key={s.id}>
              <div className="servico-topo">
                <span className="servico-num">{s.numero}</span>
                <h3 className="servico-nome">{s.nome}</h3>
              </div>
              <p className="servico-resumo">{s.resumo}</p>

              <div className="servico-dados">
                <div className="dado dado--preco">
                  <div className="dado-rotulo">a partir de</div>
                  <div className="dado-valor">{precoBRL(s.desde)}</div>
                  <div className="dado-pe">valor fechado antes de começar</div>
                </div>
                <div className="dado">
                  <div className="dado-rotulo">prazo médio</div>
                  <div className="dado-valor" style={{ fontSize: "1rem", lineHeight: 1.4 }}>
                    {s.dias}
                  </div>
                  <div className="dado-pe">{s.horas}</div>
                </div>
                <div className="dado">
                  <div className="dado-rotulo">onde</div>
                  <div className="dado-valor" style={{ fontSize: "1rem", lineHeight: 1.4 }}>
                    Baia fechada
                  </div>
                  <div className="dado-pe">o carro não fica na rua</div>
                </div>
              </div>

              <ul className="inclui">
                {s.inclui.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>

              <div className="antes-depois">
                <figure className="quadro quadro--antes">
                  <div className="quadro-img">
                    <Image
                      src={s.antes}
                      alt={`${s.nome} — antes: ${s.legendaAntes}`}
                      width={1400}
                      height={933}
                      sizes="(min-width: 640px) 45vw, 92vw"
                    />
                  </div>
                  <figcaption className="quadro-pe">
                    <span className="quadro-tag">antes</span>
                    <span>mesma luz</span>
                  </figcaption>
                  <p className="quadro-legenda">{s.legendaAntes}</p>
                </figure>

                <figure className="quadro quadro--depois">
                  <div className="quadro-img">
                    <Image
                      src={s.depois}
                      alt={`${s.nome} — depois: ${s.legendaDepois}`}
                      width={1400}
                      height={933}
                      sizes="(min-width: 640px) 45vw, 92vw"
                    />
                  </div>
                  <figcaption className="quadro-pe">
                    <span className="quadro-tag">depois</span>
                    <span>sem filtro</span>
                  </figcaption>
                  <p className="quadro-legenda">{s.legendaDepois}</p>
                </figure>
              </div>

              <div className="acoes acoes--apertado">
                <a className="botao" href="#agendar">
                  agendar {s.nome.toLowerCase()}
                </a>
                <a
                  className="botao botao--fantasma"
                  href={linkZap(
                    `Oi, Caio. Queria saber o valor fechado do ${s.nome} no ${casa.nome}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  tirar dúvida no zap
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* -------------------------------------------------- agendar */}
      <section className="bloco" id="agendar" aria-labelledby="agendar-titulo">
        <div className="miolo">
          <p className="olho">agendar</p>
          <h2 className="titulo-bloco" id="agendar-titulo">
            Diz o carro e o que quer fazer
          </h2>
          <p className="intro">
            Não tem cadastro, não tem aprovação, não tem “solicite seu orçamento”.
            Preenche e o WhatsApp abre com o pedido escrito. Eu respondo com a
            data da baia e o valor fechado.
          </p>
          <Agendar />
        </div>
      </section>

      {/* -------------------------------------------------- processo (resumo) */}
      <section className="bloco" id="processo" aria-labelledby="processo-titulo">
        <div className="miolo">
          <p className="olho">processo</p>
          <h2 className="titulo-bloco" id="processo-titulo">
            Do momento que o carro entra até a entrega
          </h2>
          <p className="intro">
            O carro fica {casa.carrosPorDia === 1 ? "sozinho" : "com um carro só"} na
            baia e passa por cinco etapas. Nenhuma delas é pulada, nem quando o
            prazo aperta.
          </p>

          <ol className="passos">
            {processo.map((p) => (
              <li className="passo" key={p.titulo}>
                <span className="passo-hora">{p.hora}</span>
                <div>
                  <h3 className="passo-titulo">{p.titulo}</h3>
                  <p className="passo-texto">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="acoes">
            <Link className="botao botao--fantasma" href="/processo">
              ver o processo completo
            </Link>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------- fecho */}
      <section className="fecho">
        <div className="miolo">
          <h2 className="fecho-titulo">
            Duas baias. Um carro por dia. Nenhuma fila de espera de três meses.
          </h2>
          <p className="fecho-texto">
            Se você tem uma dúvida específica — se o seu caso é correção ou só
            selante, quanto custa pro seu modelo — chama no WhatsApp. Respondo eu
            mesmo, entre um painel e outro.
          </p>
          <div className="acoes" style={{ marginTop: 0 }}>
            <a
              className="botao"
              href={linkZap(`Oi, Caio. Vim pelo site do ${casa.nome}.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              falar no whatsapp
            </a>
            <a className="botao botao--fantasma" href="#agendar">
              ver o formulário
            </a>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------- rodapé */}
      <footer className="rodape" id="contato">
        <div className="miolo">
          <div className="rodape-grade">
            <div>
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
            <div>
              <h3>horário</h3>
              <p>
                {casa.dias}
                <br />
                {casa.horario}
                <br />
                {casa.sabado}
              </p>
            </div>
            <div>
              <h3>telefone</h3>
              <p>
                <a href={`tel:+55${casa.zap.slice(2)}`}>{casa.telefone}</a>
              </p>
            </div>
            <div>
              <h3>whatsapp</h3>
              <p>
                <a
                  href={linkZap(`Oi, Caio. Vim pelo site do ${casa.nome}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {casa.telefone}
                </a>
              </p>
            </div>
          </div>

          <p
            style={{
              marginTop: "1.6rem",
              fontSize: "0.85rem",
              color: "var(--perola-fraco)",
            }}
          >
            {casa.estacionamento}
          </p>

          <div className="rodape-fim">
            <span>
              {casa.nome} · desde {new Date().getFullYear() - casa.anos}
            </span>
            <a href="#capa-titulo">voltar ao topo</a>
          </div>
        </div>
      </footer>

      {/* -------------------------------------------------- barra do celular */}
      <div className="barra">
        <div className="barra-info">
          <strong>a partir de {precoBRL(menorPreco)}</strong>
          preço e prazo na página
        </div>
        <a className="botao" href="#agendar">
          agendar
        </a>
      </div>
    </>
  );
}
