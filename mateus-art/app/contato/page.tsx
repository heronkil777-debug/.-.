import Link from "next/link";
import { lerConteudo } from "@/lib/dados";
import { Surgir } from "@/lib/vista/Surgir";
import { IconeDiscord, IconeTikTok, IconeSeta } from "@/lib/vista/Icones";

export const dynamic = "force-dynamic";

export default async function Contato() {
  const { perfil } = await lerConteudo();

  return (
    <section className="secao">
      <div className="faixa">
        <Surgir>
          <div className="cabeca-pagina">
            <div className="minusculo">contato</div>
            <h1>Fale comigo</h1>
            <p className="fraco">
              Discord é o lugar mais rápido para conversar sobre a ideia e mandar referências. O
              TikTok é onde eu posto as artes.
            </p>
          </div>
        </Surgir>

        <div className="contatos">
          {perfil.discord ? (
            <Surgir className="cartao contato-card" atraso={60}>
              <div className="contato-icone"><IconeDiscord tamanho={22} /></div>
              <b>Discord</b>
              <code>{perfil.discordNome || perfil.discord}</code>
              <p className="fraco" style={{ fontSize: "0.86rem" }}>
                Mande a mensagem gerada na montagem e as referências.
              </p>
              <a className="botao" href={perfil.discord} target="_blank" rel="noreferrer">
                abrir Discord <IconeSeta tamanho={15} />
              </a>
            </Surgir>
          ) : null}

          {perfil.tiktok ? (
            <Surgir className="cartao contato-card" atraso={120}>
              <div className="contato-icone"><IconeTikTok tamanho={22} /></div>
              <b>TikTok</b>
              <code>{perfil.tiktokNome || perfil.tiktok}</code>
              <p className="fraco" style={{ fontSize: "0.86rem" }}>
                Artes novas, processos e o que está na fila.
              </p>
              <a className="botao claro" href={perfil.tiktok} target="_blank" rel="noreferrer">
                abrir TikTok <IconeSeta tamanho={15} />
              </a>
            </Surgir>
          ) : null}
        </div>

        <Surgir className="aviso" atraso={180}>
          Antes de me chamar, adianta muito: monte o pedido no site (leva um minuto), copie a
          mensagem e me mande junto com as imagens de referência.{" "}
          <Link href="/montar" style={{ textDecoration: "underline" }}>
            Montar agora
          </Link>
          .
        </Surgir>
      </div>
    </section>
  );
}
