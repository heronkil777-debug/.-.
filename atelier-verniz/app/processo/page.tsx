import Image from "next/image";
import Link from "next/link";

import { casa, linkZap, processo, servicos } from "@/lib/estudio";

export const metadata = {
  title: `Processo — ${casa.nome}`,
  description:
    "O que acontece com o carro do momento que entra no Atelier Verniz até a entrega: recebimento com laudo, lavagem técnica, bancada, inspeção com luz e revisão com o cliente.",
};

export default function Processo() {
  return (
    <>
      <header className="topo">
        <Link className="topo-marca" href="/">
          Atelier <span>Verniz</span>
        </Link>
        <nav className="topo-nav" aria-label="Seções">
          <Link href="/#servicos">serviços</Link>
          <Link href="/#agendar">agendar</Link>
          <Link href="/processo">processo</Link>
        </nav>
        <a className="topo-tel" href={`tel:+55${casa.zap.slice(2)}`}>
          {casa.telefone}
        </a>
      </header>

      <section className="processo-topo">
        <div className="miolo">
          <Link className="voltar" href="/">
            ← voltar
          </Link>
          <p className="olho">processo</p>
          <h1 className="processo-titulo">
            O carro fica {casa.carrosPorDia === 1 ? "um por dia" : "na baia"}.
            Aqui está o que acontece enquanto ele está aqui.
          </h1>
          <p className="processo-intro">
            Não tem etapa secreta nem produto milagroso. É bancada, luz de
            inspeção e tempo. Esta página existe para você saber exatamente o que
            está pagando.
          </p>
        </div>
      </section>

      <section className="bloco">
        <div className="miolo">
          <ol className="passos">
            {processo.map((p, i) => (
              <li className="passo" key={p.titulo}>
                <span className="passo-hora">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="passo-hora-linha">{p.hora}</p>
                  <h2 className="passo-titulo" style={{ fontSize: "1.3rem" }}>
                    {p.titulo}
                  </h2>
                  <p className="passo-texto">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>

          <h2 className="titulo-bloco" style={{ marginTop: "2.6rem" }}>
            O que fica pronto em cada serviço
          </h2>
          <ul className="inclui" style={{ gap: "0.7rem" }}>
            {servicos.map((s) => (
              <li key={s.id}>
                <strong style={{ fontWeight: 500 }}>{s.nome}</strong> —{" "}
                {s.dias}, {s.horas}, a partir de{" "}
                {s.desde.toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL",
                  maximumFractionDigits: 0,
                })}
                .
              </li>
            ))}
          </ul>

          <figure className="quadro" style={{ marginTop: "2.4rem" }}>
            <div className="quadro-img" style={{ aspectRatio: "16 / 9" }}>
              <Image
                src="/images/capa.jpg"
                alt="Pintura espelhando as luzes do galpão depois do serviço"
                width={1400}
                height={933}
                sizes="(min-width: 760px) 55vw, 92vw"
              />
            </div>
            <figcaption className="quadro-pe">
              <span className="quadro-tag">resultado</span>
              <span>mesma luz da inspeção</span>
            </figcaption>
          </figure>

          <div className="acoes">
            <Link className="botao" href="/#agendar">
              agendar um dia na baia
            </Link>
            <a
              className="botao botao--fantasma"
              href={linkZap(`Oi, Caio. Queria entender o processo antes de agendar.`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              perguntar no whatsapp
            </a>
          </div>
        </div>
      </section>

      <footer className="rodape">
        <div className="miolo">
          <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--perola-fraco)" }}>
            {casa.nome} · {casa.endereco}, {casa.bairro} — {casa.cidade} ·{" "}
            {casa.dias}, {casa.horario}
          </p>
        </div>
      </footer>
    </>
  );
}
