import Link from "next/link";

export const metadata = { title: "Essa comanda não existe — Última Chapa" };

export default function NaoEncontrado() {
  return (
    <main className="miolo" style={{ paddingBlock: "clamp(3rem,12vw,7rem)" }}>
      <p className="olho">comanda não encontrada</p>
      <h1 className="anotacao" style={{ fontSize: "clamp(2.2rem,10vw,3.6rem)", margin: "0 0 1rem" }}>
        Essa aqui não saiu da chapa.
      </h1>
      <p style={{ color: "rgba(241,230,208,.75)", maxWidth: "44ch" }}>
        O link pode estar velho — a comanda muda toda noite. A de hoje está na
        primeira página.
      </p>
      <p style={{ marginTop: "1.6rem" }}>
        <Link href="/" style={{ color: "#c5d93a" }}>
          ver a comanda de hoje
        </Link>
      </p>
    </main>
  );
}
