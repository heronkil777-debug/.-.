import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <p className="eyebrow">Erro 404</p>
      <h1>
        Essa prova <em>não está na mesa</em>.
      </h1>
      <p className="lede">
        O endereço aponta para uma ficha que não existe — ou que foi removida do
        caderno.
      </p>
      <p style={{ marginTop: 28 }}>
        <Link href="/" className="voltar" style={{ marginBottom: 0 }}>
          ← voltar para as provas
        </Link>
      </p>
    </>
  );
}
