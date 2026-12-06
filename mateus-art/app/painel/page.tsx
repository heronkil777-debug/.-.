import Link from "next/link";
import { lerConteudo, lerPedidos } from "@/lib/dados";
import { configurado } from "@/lib/servidor/supa";
import { estaLogado } from "@/lib/sessao";
import { Entrar } from "@/lib/vista/Entrar";
import { Painel } from "@/lib/vista/Painel";

export const dynamic = "force-dynamic";

export default async function PainelPagina() {
  const logado = await estaLogado();
  const { perfil, categorias, servicos, pacotes, galeria, pagamento } = await lerConteudo();
  /* só busca a lista de pedidos quando o painel está destrancado */
  const pedidos = logado ? await lerPedidos() : [];

  /* sem senha configurada o painel explica o que falta em vez de pedir senha */
  const temSenha = Boolean(process.env.ADMIN_SENHA);

  return (
    <>
      <section className="secao">
        <div className="faixa">
          {!temSenha ? (
            <div className="cartao painel-bloco">
              <h1 style={{ fontSize: "1.6rem" }}>Falta definir a senha do painel</h1>
              <p style={{ fontSize: "0.92rem" }}>
                Para o painel abrir, o site precisa da variável <code>ADMIN_SENHA</code>. No
                computador é o arquivo <code>.env.local</code>; no Vercel é em{" "}
                <b>Settings → Environment Variables</b>. Depois reinicie o site.
              </p>
              <p className="fraco" style={{ fontSize: "0.85rem" }}>
                Passo a passo completo: <code>banco/LEIA-ME-BANCO.txt</code>
              </p>
              <Link className="botao claro pequeno" href="/" style={{ justifySelf: "start" }}>
                voltar ao site
              </Link>
            </div>
          ) : !logado ? (
            <Entrar />
          ) : (
            <Painel
              perfilInicial={perfil}
              categoriasIniciais={categorias}
              servicosIniciais={servicos}
              pacotesIniciais={pacotes}
              galeriaInicial={galeria}
              pagamentoInicial={pagamento}
              pedidosIniciais={pedidos}
              bancoLigado={configurado}
            />
          )}
        </div>
      </section>
    </>
  );
}
