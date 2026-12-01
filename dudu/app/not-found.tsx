import { linkZap } from "@/lib/loja";

export default function NaoAchou() {
  return (
    <main className="fecho" style={{ minHeight: "80vh", display: "grid", placeItems: "center" }}>
      <div className="faixa">
        <span className="olho" style={{ justifyContent: "center" }}>
          página 404
        </span>
        <h2>Essa página saiu do cardápio.</h2>
        <p>Mas a chapa continua quente. Volta pro site ou chama no WhatsApp.</p>
        <div className="fecho-botoes">
          <a className="botao botao-brasa" href="/">
            voltar pro site
          </a>
          <a className="botao botao-vazio" href={linkZap("Oi, Du! Vim pelo site.")}>
            falar no whatsapp
          </a>
        </div>
      </div>
    </main>
  );
}
