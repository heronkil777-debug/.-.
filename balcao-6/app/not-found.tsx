import Link from "next/link";

export const metadata = { title: "Página não encontrada — Balcão 6" };

export default function NaoEncontrado() {
  return (
    <main className="miolo" style={{ paddingBlock: "clamp(3rem, 12vw, 6rem)" }}>
      <p className="olho">nada aqui</p>
      <h1 className="titulo" style={{ fontSize: "clamp(2rem, 8vw, 3rem)", margin: "0 0 1rem" }}>
        Essa página não existe.
      </h1>
      <p style={{ color: "var(--sumi-suave)", maxWidth: "44ch" }}>
        O menu muda todo dia, mas o endereço é sempre o mesmo.
      </p>
      <p style={{ marginTop: "1.5rem" }}>
        <Link className="botao" href="/">
          ver o balcão de hoje
        </Link>
      </p>
    </main>
  );
}
