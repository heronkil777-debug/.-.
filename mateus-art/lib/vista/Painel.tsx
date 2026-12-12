"use client";

import Link from "next/link";
import { useState } from "react";
import type { Categoria, Galeria, Pacote, Pagamento, Pedido, Perfil, Servico } from "../conteudo";
import { dinheiro } from "../pedido";
import { CampoImagem } from "./CampoImagem";
import { QrPix } from "./QrPix";
import {
  IconeCheck,
  IconeFechar,
  IconeLixeira,
  IconeMais,
  IconeSetaBaixo,
  IconeSetaCima,
} from "./Icones";

type Aba = "perfil" | "aparencia" | "servicos" | "categorias" | "pacotes" | "galeria" | "pagamento" | "pedidos";
type Aviso = { tipo: "erro" | "bom"; texto: string } | null;

const novoId = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

export function Painel({
  perfilInicial,
  categoriasIniciais,
  servicosIniciais,
  pacotesIniciais,
  galeriaInicial,
  pagamentoInicial,
  pedidosIniciais,
  bancoLigado,
}: {
  perfilInicial: Perfil;
  categoriasIniciais: Categoria[];
  servicosIniciais: Servico[];
  pacotesIniciais: Pacote[];
  galeriaInicial: Galeria[];
  pagamentoInicial: Pagamento;
  pedidosIniciais: Pedido[];
  bancoLigado: boolean;
}) {
  const [aba, setAba] = useState<Aba>("perfil");
  const [aviso, setAviso] = useState<Aviso>(null);
  const [salvando, setSalvando] = useState(false);

  const [perfil, setPerfil] = useState<Perfil>(perfilInicial);
  const [categorias, setCategorias] = useState<Categoria[]>(categoriasIniciais);
  const [servicos, setServicos] = useState<Servico[]>(servicosIniciais);
  const [pacotes, setPacotes] = useState<Pacote[]>(pacotesIniciais);
  const [galeria, setGaleria] = useState<Galeria[]>(galeriaInicial);
  const [pagamento, setPagamento] = useState<Pagamento>(pagamentoInicial);
  const [listaCategorias, setListaCategorias] = useState<Categoria[]>(categoriasIniciais);

  async function salvar(parte: Aba, dados: unknown) {
    setSalvando(true);
    setAviso(null);
    try {
      const r = await fetch("/api/painel/salvar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parte, dados }),
      });
      const json = (await r.json()) as { ok?: boolean; erro?: string };
      if (!r.ok) throw new Error(json.erro || "não salvou");
      setAviso({ tipo: "bom", texto: "Salvo. O site público já está mostrando isso." });
      // recarrega para vir o conteúdo vindo do banco (é o que o visitante vê)
      setTimeout(() => window.location.reload(), 900);
    } catch (e) {
      setAviso({ tipo: "erro", texto: (e as Error).message });
    } finally {
      setSalvando(false);
    }
  }

  function mover<T>(lista: T[], de: number, para: number): T[] {
    if (para < 0 || para >= lista.length) return lista;
    const copia = [...lista];
    const [item] = copia.splice(de, 1);
    copia.splice(para, 0, item);
    return copia;
  }

  return (
    <div className="painel">
      <div className="painel-topo">
        <div>
          <div className="minusculo">painel do artista</div>
          <h1 style={{ fontSize: "clamp(1.5rem, 4vw, 2rem)" }}>Tudo que o site mostra</h1>
        </div>
        <div className="linha" style={{ gap: "0.4rem" }}>
          <Link className="botao fantasma pequeno" href="/api/diagnostico" target="_blank">
            diagnóstico
          </Link>
          <Link className="botao claro pequeno" href="/" target="_blank">
            ver o site
          </Link>
          <Sair />
        </div>
      </div>

      {!bancoLigado ? (
        <div className="aviso erro" style={{ marginBottom: "0.8rem" }}>
          <b>O banco não está ligado.</b> As variáveis SUPABASE_URL e
          SUPABASE_SERVICE_ROLE_KEY não chegaram neste servidor, então nada pode ser salvo. O site
          público continua abrindo com o conteúdo inicial — veja <code>banco/LEIA-ME-BANCO.txt</code>{" "}
          para ligar em dois minutos.
        </div>
      ) : null}

      <div className="abas">
        {(
          [
            ["perfil", "Perfil"],
            ["aparencia", "Aparência"],
            ["servicos", "Serviços e preços"],
            ["categorias", "Categorias"],
            ["pacotes", "Pacotes"],
            ["galeria", "Portfólio"],
            ["pagamento", "Pagamento"],
            ["pedidos", pedidosIniciais.length ? `Pedidos (${pedidosIniciais.length})` : "Pedidos"],
          ] as [Aba, string][]
        ).map(([chave, nome]) => (
          <button
            key={chave}
            className={`aba ${aba === chave ? "ativa" : ""}`}
            onClick={() => {
              setAba(chave);
              setAviso(null);
            }}
          >
            {nome}
          </button>
        ))}
      </div>

      {aviso ? <div className={`aviso ${aviso.tipo}`} style={{ marginBottom: "0.8rem" }}>{aviso.texto}</div> : null}

      {/* ---------------- perfil ---------------- */}
      {aba === "perfil" ? (
        <div className="cartao painel-bloco">
          <div className="painel-grade">
            <CampoImagem
              valor={perfil.foto}
              aoMudar={(foto) => setPerfil({ ...perfil, foto })}
              pasta="fotos"
              rotulo="foto / avatar"
              proporcao="4 / 5"
            />
            <CampoImagem
              valor={perfil.logo}
              aoMudar={(logo) => setPerfil({ ...perfil, logo })}
              pasta="fotos"
              rotulo="logo do topo"
              proporcao="1 / 1"
            />
          </div>

          <div className="painel-campos">
            <Campo rotulo="nome artístico" valor={perfil.nome} aoMudar={(v) => setPerfil({ ...perfil, nome: v })} />
            <Campo rotulo="linha embaixo do nome" valor={perfil.titulo} aoMudar={(v) => setPerfil({ ...perfil, titulo: v })} />
            <Campo rotulo="descrição" valor={perfil.bio} aoMudar={(v) => setPerfil({ ...perfil, bio: v })} longo />
            <Campo rotulo="frase sobre o estilo" valor={perfil.estilo} aoMudar={(v) => setPerfil({ ...perfil, estilo: v })} longo />
            <Campo rotulo="link do Discord" valor={perfil.discord} aoMudar={(v) => setPerfil({ ...perfil, discord: v })} />
            <Campo rotulo="seu nome no Discord" valor={perfil.discordNome} aoMudar={(v) => setPerfil({ ...perfil, discordNome: v })} />
            <Campo rotulo="link do TikTok" valor={perfil.tiktok} aoMudar={(v) => setPerfil({ ...perfil, tiktok: v })} />
            <Campo rotulo="seu @ no TikTok" valor={perfil.tiktokNome} aoMudar={(v) => setPerfil({ ...perfil, tiktokNome: v })} />
          </div>

          <Barra salvar={() => salvar("perfil", perfil)} salvando={salvando} />
        </div>
      ) : null}

      {/* ---------------- aparência ---------------- */}
      {aba === "aparencia" ? (
        <div className="cartao painel-bloco">
          <h2 className="escolha-titulo">Cor de fundo</h2>
          <p className="escolha-dica">
            Papel claro ou fundo escuro, no site inteiro. O texto se ajusta sozinho para
            continuar legível.
          </p>

          <div className="temas" role="radiogroup" aria-label="Cor do site">
            {(
              [
                ["claro", "Claro", "Papel, como está hoje"],
                ["escuro", "Escuro", "Fundo escuro, texto claro"],
              ] as const
            ).map(([valor, nome, desc]) => (
              <button
                key={valor}
                type="button"
                role="radio"
                aria-checked={perfil.tema === valor}
                className={`tema-opcao ${valor} ${perfil.tema === valor ? "ativa" : ""}`}
                onClick={() => setPerfil({ ...perfil, tema: valor })}
              >
                <span className="tema-amostra" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <b>{nome}</b>
                <small>{desc}</small>
                {perfil.tema === valor ? <span className="tema-marca">escolhido</span> : null}
              </button>
            ))}
          </div>

          <hr className="separador-aparencia" />

          <h2 className="escolha-titulo">Fonte</h2>
          <p className="escolha-dica">
            O conjunto de letras do site: título, nome e texto. Só o nome artístico usa letra
            cursiva — preço, botão e campo continuam em letra de leitura.
          </p>

          <div className="gostos" role="radiogroup" aria-label="Fonte do site">
            {(
              [
                ["classica", "Clássica", "Como está hoje: nome cursivo, título serifado, texto limpo."],
                ["elegante", "Elegante", "Tudo serifado, leve e fino. Ar de galeria."],
                ["moderna", "Moderna", "Título geométrico e texto reto. Visual de estúdio."],
                ["impacto", "Impacto", "Título grosso de cartaz, texto largo. Chama atenção."],
                ["geometrica", "Geométrica", "Título redondo e firme, texto reto. Bem legível."],
              ] as const
            ).map(([valor, nome, desc]) => (
              <button
                key={valor}
                type="button"
                role="radio"
                aria-checked={perfil.fonte === valor}
                className={`gosto f-${valor} ${perfil.fonte === valor ? "ativa" : ""}`}
                onClick={() => setPerfil({ ...perfil, fonte: valor })}
              >
                <span className="amostra" aria-hidden="true">
                  <span className="amostra-nome">{perfil.nome || "Mateus"}</span>
                  <span className="amostra-texto">Comissões abertas · a partir de R$ 30</span>
                </span>
                <b>{nome}</b>
                <small>{desc}</small>
                {perfil.fonte === valor ? <span className="gosto-marca">escolhida</span> : null}
              </button>
            ))}
          </div>

          <hr className="separador-aparencia" />

          <h2 className="escolha-titulo">Cor de destaque</h2>
          <p className="escolha-dica">
            A cor do preço, do botão principal e do que está selecionado. O resto do site não
            muda.
          </p>

          <div className="gostos" role="radiogroup" aria-label="Cor de destaque">
            {(
              [
                ["ferrugem", "Ferrugem", "O laranja queimado de hoje"],
                ["vinho", "Vinho", "Vermelho escuro, quente"],
                ["floresta", "Floresta", "Verde profundo"],
                ["oceano", "Oceano", "Azul firme"],
                ["grafite", "Grafite", "Cinza escuro, discreto"],
              ] as const
            ).map(([valor, nome, desc]) => (
              <button
                key={valor}
                type="button"
                role="radio"
                aria-checked={perfil.paleta === valor}
                className={`gosto p-${valor} ${perfil.paleta === valor ? "ativa" : ""}`}
                onClick={() => setPerfil({ ...perfil, paleta: valor })}
              >
                <span className="paleta-amostra" aria-hidden="true">
                  <i />
                  <span />
                </span>
                <b>{nome}</b>
                <small>{desc}</small>
                {perfil.paleta === valor ? <span className="gosto-marca">escolhida</span> : null}
              </button>
            ))}
          </div>

          <Barra salvar={() => salvar("perfil", perfil)} salvando={salvando} />
        </div>
      ) : null}

      {/* ---------------- serviços ---------------- */}
      {aba === "servicos" ? (
        <div className="cartao painel-bloco">
          <p className="fraco" style={{ fontSize: "0.86rem", marginBottom: "0.7rem" }}>
            Preço em reais. Pode escrever “130” ou “130,50”. A ordem aqui é a ordem do site.
          </p>

          <div className="tabela-servicos">
            <div className="tabela-cabeca">
              <span>nome</span>
              <span>categoria</span>
              <span>preço</span>
              <span>imagem</span>
              <span />
            </div>

            {servicos.map((s, i) => (
              <div className="tabela-linha" key={s.id}>
                <div className="tabela-celula">
                  <input value={s.nome} onChange={(e) => setServicos(servicos.map((x, k) => (k === i ? { ...x, nome: e.target.value } : x)))} aria-label={`nome do serviço ${i + 1}`} />
                  <input
                    className="descricao-servico"
                    value={s.descricao}
                    placeholder="descrição curta"
                    onChange={(e) => setServicos(servicos.map((x, k) => (k === i ? { ...x, descricao: e.target.value } : x)))}
                    aria-label={`descrição do serviço ${i + 1}`}
                  />
                </div>

                <select
                  value={s.categoria}
                  aria-label={`categoria do serviço ${i + 1}`}
                  onChange={(e) => setServicos(servicos.map((x, k) => (k === i ? { ...x, categoria: e.target.value } : x)))}
                >
                  {categorias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>

                <input
                  value={String(s.preco)}
                  inputMode="decimal"
                  aria-label={`preço do serviço ${i + 1}`}
                  onChange={(e) =>
                    setServicos(
                      servicos.map((x, k) =>
                        k === i ? { ...x, preco: Number(e.target.value.replace(",", ".")) || 0 } : x,
                      ),
                    )
                  }
                />

                <CampoImagem
                  valor={s.imagem.startsWith("http") ? s.imagem : ""}
                  aoMudar={(imagem) => setServicos(servicos.map((x, k) => (k === i ? { ...x, imagem } : x)))}
                  pasta="servicos"
                  rotulo="arte"
                  proporcao="4 / 3"
                />

                <div className="tabela-botoes">
                  <button className="botao fantasma pequeno" aria-label="subir" onClick={() => setServicos(mover(servicos, i, i - 1))}>
                    <IconeSetaCima tamanho={14} />
                  </button>
                  <button className="botao fantasma pequeno" aria-label="descer" onClick={() => setServicos(mover(servicos, i, i + 1))}>
                    <IconeSetaBaixo tamanho={14} />
                  </button>
                  <button
                    className="botao fantasma pequeno"
                    aria-label="apagar"
                    onClick={() => setServicos(servicos.filter((_, k) => k !== i))}
                  >
                    <IconeLixeira tamanho={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            className="botao claro pequeno"
            onClick={() =>
              setServicos([
                ...servicos,
                {
                  id: novoId("serv"),
                  categoria: categorias[0]?.id ?? "ilustracoes",
                  nome: "novo serviço",
                  preco: 0,
                  descricao: "",
                  imagem: "",
                  ordem: servicos.length,
                },
              ])
            }
          >
            <IconeMais tamanho={14} /> adicionar serviço
          </button>

          <Barra salvar={() => salvar("servicos", servicos)} salvando={salvando} />
        </div>
      ) : null}

      {/* ---------------- pacotes ---------------- */}
      {aba === "pacotes" ? (
        <div className="painel-pilha">
          <div className="aviso" style={{ fontSize: "0.85rem" }}>
            <b>Inclui:</b> escreva o nome exato dos serviços que o pacote já cobre (um por
            vírgula). O site usa esses nomes para não cobrar duas vezes na montagem.
          </div>

          {pacotes.map((p, i) => (
            <div className="cartao painel-bloco" key={p.id}>
              <div className="linha entre">
                <b>{p.nome || "pacote sem nome"}</b>
                <div className="linha" style={{ gap: "0.3rem" }}>
                  <label className="linha" style={{ gap: "0.25rem", fontSize: "0.8rem" }}>
                    <input
                      type="checkbox"
                      checked={p.destaque}
                      style={{ width: "auto" }}
                      onChange={(e) => setPacotes(pacotes.map((x, k) => (k === i ? { ...x, destaque: e.target.checked } : x)))}
                    />
                    em destaque
                  </label>
                  <button
                    className="botao fantasma pequeno"
                    onClick={() => setPacotes(pacotes.filter((_, k) => k !== i))}
                    aria-label="apagar pacote"
                  >
                    <IconeLixeira tamanho={14} />
                  </button>
                </div>
              </div>

              <div className="painel-campos">
                <Campo rotulo="nome" valor={p.nome} aoMudar={(v) => setPacotes(pacotes.map((x, k) => (k === i ? { ...x, nome: v } : x)))} />
                <Campo
                  rotulo="preço"
                  valor={String(p.preco)}
                  aoMudar={(v) => setPacotes(pacotes.map((x, k) => (k === i ? { ...x, preco: Number(v.replace(",", ".")) || 0 } : x)))}
                />
                <Campo rotulo="resumo (uma linha)" valor={p.resumo} aoMudar={(v) => setPacotes(pacotes.map((x, k) => (k === i ? { ...x, resumo: v } : x)))} />
                <Campo
                  rotulo="itens mostrados (um por linha)"
                  valor={p.itens.join("\n")}
                  longo
                  aoMudar={(v) => setPacotes(pacotes.map((x, k) => (k === i ? { ...x, itens: v.split("\n") } : x)))}
                />
                <Campo
                  rotulo="serviços já incluídos (nomes separados por vírgula)"
                  valor={p.inclui.join(", ")}
                  longo
                  aoMudar={(v) =>
                    setPacotes(
                      pacotes.map((x, k) =>
                        k === i ? { ...x, inclui: v.split(",").map((s) => s.trim()).filter(Boolean) } : x,
                      ),
                    )
                  }
                />
              </div>

              <CampoImagem
                valor={p.imagem.startsWith("http") ? p.imagem : ""}
                aoMudar={(imagem) => setPacotes(pacotes.map((x, k) => (k === i ? { ...x, imagem } : x)))}
                pasta="pacotes"
                rotulo="arte do pacote"
              />
            </div>
          ))}

          <button
            className="botao claro pequeno"
            onClick={() =>
              setPacotes([
                ...pacotes,
                {
                  id: novoId("pac"),
                  nome: "novo pacote",
                  preco: 0,
                  resumo: "",
                  itens: [],
                  inclui: [],
                  imagem: "",
                  destaque: false,
                  ordem: pacotes.length,
                },
              ])
            }
          >
            <IconeMais tamanho={14} /> adicionar pacote
          </button>

          <Barra salvar={() => salvar("pacotes", pacotes)} salvando={salvando} />
        </div>
      ) : null}

      {/* ---------------- galeria ---------------- */}
      {aba === "galeria" ? (
        <div className="painel-pilha">
          <p className="fraco" style={{ fontSize: "0.86rem" }}>
            Cada arte tem título, descrição e categoria. A ordem aqui é a ordem da galeria.
          </p>

          <div className="galeria-painel">
            {galeria.map((g, i) => (
              <div className="cartao arte-editor" key={g.id}>
                <CampoImagem
                  valor={g.imagem.startsWith("http") ? g.imagem : ""}
                  aoMudar={(imagem) => setGaleria(galeria.map((x, k) => (k === i ? { ...x, imagem } : x)))}
                  pasta="artes"
                  rotulo="arte"
                  proporcao="1 / 1"
                />
                <div className="painel-campos">
                  <Campo rotulo="título" valor={g.titulo} aoMudar={(v) => setGaleria(galeria.map((x, k) => (k === i ? { ...x, titulo: v } : x)))} />
                  <Campo rotulo="categoria" valor={g.categoria} aoMudar={(v) => setGaleria(galeria.map((x, k) => (k === i ? { ...x, categoria: v } : x)))} />
                  <Campo rotulo="descrição" valor={g.descricao} longo aoMudar={(v) => setGaleria(galeria.map((x, k) => (k === i ? { ...x, descricao: v } : x)))} />
                </div>
                <div className="linha" style={{ gap: "0.3rem" }}>
                  <button className="botao fantasma pequeno" onClick={() => setGaleria(mover(galeria, i, i - 1))} aria-label="subir">
                    <IconeSetaCima tamanho={14} />
                  </button>
                  <button className="botao fantasma pequeno" onClick={() => setGaleria(mover(galeria, i, i + 1))} aria-label="descer">
                    <IconeSetaBaixo tamanho={14} />
                  </button>
                  <button className="botao fantasma pequeno" onClick={() => setGaleria(galeria.filter((_, k) => k !== i))} aria-label="apagar">
                    <IconeLixeira tamanho={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            className="botao claro pequeno"
            onClick={() =>
              setGaleria([
                ...galeria,
                { id: novoId("art"), imagem: "", titulo: "", descricao: "", categoria: "", ordem: galeria.length },
              ])
            }
          >
            <IconeMais tamanho={14} /> adicionar arte
          </button>

          <Barra salvar={() => salvar("galeria", galeria)} salvando={salvando} />
        </div>
      ) : null}

      {/* ---------------- pagamento ---------------- */}
      {aba === "pagamento" ? (
        <div className="cartao painel-bloco">
          <div className="painel-campos">
            <Campo rotulo="nome do titular" valor={pagamento.titular} aoMudar={(v) => setPagamento({ ...pagamento, titular: v })} />
            <Campo rotulo="chave Pix" valor={pagamento.chave} aoMudar={(v) => setPagamento({ ...pagamento, chave: v })} />
            <Campo rotulo="tipo de chave (cpf, e-mail, telefone, aleatória)" valor={pagamento.tipoChave} aoMudar={(v) => setPagamento({ ...pagamento, tipoChave: v })} />
            <Campo rotulo="instruções" valor={pagamento.instrucoes} longo aoMudar={(v) => setPagamento({ ...pagamento, instrucoes: v })} />
            <Campo
              rotulo="condições (uma por linha)"
              valor={pagamento.condicoes.join("\n")}
              longo
              aoMudar={(v) => setPagamento({ ...pagamento, condicoes: v.split("\n") })}
            />
          </div>

          <div className="qr-painel">
            <div>
              <div className="minusculo" style={{ marginBottom: "0.35rem" }}>o QR que o site mostra</div>
              <QrPix
                chave={pagamento.chave}
                tipoChave={pagamento.tipoChave}
                titular={pagamento.titular}
                tamanho={196}
                comCodigo
              />
            </div>
            <p className="fraco" style={{ fontSize: "0.82rem", margin: 0 }}>
              O QR é desenhado a partir da chave acima — não precisa subir imagem. Se você trocar a
              chave e salvar, o QR muda junto. O texto do “copia e cola” também sai daqui, com o
              valor em aberto para quem paga digitar (ou o valor exato quando ele abre este QR).
            </p>
          </div>

          <CampoImagem
            valor={pagamento.qr.startsWith("http") ? pagamento.qr : ""}
            aoMudar={(qr) => setPagamento({ ...pagamento, qr })}
            pasta="pix"
            rotulo="QR pronto do banco (opcional)"
            proporcao="1 / 1"
          />
          <p className="fraco" style={{ fontSize: "0.78rem" }}>
            Só use isso se quiser o QR com valor fixo gerado pelo seu banco. Se tiver uma imagem
            aqui, ela vale no lugar do QR automático.
          </p>

          <Barra salvar={() => salvar("pagamento", pagamento)} salvando={salvando} />
        </div>
      ) : null}

      {/* ---------------- categorias ---------------- */}
      {aba === "categorias" ? (
        <div className="cartao painel-bloco">
          <p className="fraco" style={{ fontSize: "0.86rem", marginBottom: "0.7rem" }}>
            As categorias são as seções do catálogo (Ilustrações, Estilos de arte…). O nome e a
            descrição aparecem no filtro da página de comissões. Se você apagar uma categoria, os
            serviços dela continuam salvos — basta escolher outra categoria para eles.
          </p>

          <div className="painel-pilha">
            {listaCategorias.map((c, i) => (
              <div className="cartao" key={c.id} style={{ padding: "0.7rem" }}>
                <div className="painel-campos">
                  <div className="campo">
                    <label>nome da categoria {i + 1}</label>
                    <input
                      value={c.nome}
                      aria-label={`nome da categoria ${i + 1}`}
                      onChange={(e) => setListaCategorias(listaCategorias.map((x, k) => (k === i ? { ...x, nome: e.target.value } : x)))}
                    />
                  </div>
                  <div className="campo">
                    <label>descrição curta</label>
                    <input
                      value={c.descricao}
                      placeholder="do ícone ao cenário completo"
                      aria-label={`descrição da categoria ${i + 1}`}
                      onChange={(e) => setListaCategorias(listaCategorias.map((x, k) => (k === i ? { ...x, descricao: e.target.value } : x)))}
                    />
                  </div>
                </div>
                <div className="linha" style={{ gap: "0.4rem", marginTop: "0.5rem" }}>
                  <span className="fraco" style={{ fontSize: "0.76rem", marginRight: "auto" }}>
                    {servicos.filter((s) => s.categoria === c.id).length} serviço(s) nesta categoria
                  </span>
                  <button className="botao fantasma pequeno" aria-label="subir" onClick={() => setListaCategorias(mover(listaCategorias, i, i - 1))}>
                    <IconeSetaCima tamanho={14} />
                  </button>
                  <button className="botao fantasma pequeno" aria-label="descer" onClick={() => setListaCategorias(mover(listaCategorias, i, i + 1))}>
                    <IconeSetaBaixo tamanho={14} />
                  </button>
                  <button className="botao fantasma pequeno" aria-label="apagar" onClick={() => setListaCategorias(listaCategorias.filter((_, k) => k !== i))}>
                    <IconeLixeira tamanho={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            className="botao claro pequeno"
            style={{ marginTop: "0.6rem" }}
            onClick={() =>
              setListaCategorias([
                ...listaCategorias,
                { id: novoId("cat"), nome: "nova categoria", descricao: "", ordem: listaCategorias.length },
              ])
            }
          >
            <IconeMais tamanho={14} /> adicionar categoria
          </button>

          <Barra salvar={() => salvar("categorias", listaCategorias)} salvando={salvando} />
        </div>
      ) : null}

      {/* ---------------- pedidos ---------------- */}
      {aba === "pedidos" ? <PedidosRecebidos pedidos={pedidosIniciais} /> : null}
    </div>
  );
}

function PedidosRecebidos({ pedidos }: { pedidos: Pedido[] }) {
  const [copiado, setCopiado] = useState("");
  if (!pedidos.length) {
    return (
      <div className="cartao painel-bloco">
        <h2 style={{ fontSize: "1.1rem", marginBottom: "0.4rem" }}>Nenhum pedido ainda</h2>
        <p className="fraco" style={{ fontSize: "0.88rem" }}>
          Quando alguém terminar a montagem e clicar em <b>gerar pedido</b>, o resumo aparece aqui —
          junto com o total e a lista do que foi escolhido. O cliente continua falando com você no
          Discord ou no TikTok; isto é só o registro, para você não perder pedido de vista.
        </p>
      </div>
    );
  }

  return (
    <div className="painel-pilha">
      <div className="aviso" style={{ fontSize: "0.84rem" }}>
        {pedidos.length} pedido(s) recebidos pelo site. Os mais novos aparecem primeiro.
      </div>

      {pedidos.map((p) => (
        <div className="cartao" key={p.id} style={{ padding: "0.8rem" }}>
          <div className="linha" style={{ gap: "0.5rem", alignItems: "baseline" }}>
            <b style={{ marginRight: "auto" }}>{p.pacote || "montagem peça por peça"}</b>
            <span className="etiqueta acento">{dinheiro(p.total)}</span>
            <span className="fraco" style={{ fontSize: "0.76rem" }}>{dataCurta(p.criadoEm)}</span>
          </div>

          {p.escolhidos.length ? (
            <div className="linha" style={{ gap: "0.3rem", flexWrap: "wrap", margin: "0.5rem 0" }}>
              {p.escolhidos.map((e) => (
                <span className="etiqueta" key={e}>{e}</span>
              ))}
            </div>
          ) : null}

          <pre className="pedido-texto">{p.mensagem}</pre>

          <button
            className="botao claro pequeno"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(p.mensagem);
                setCopiado(p.id);
              } catch {
                setCopiado("erro");
              }
            }}
          >
            <IconeCheck tamanho={14} /> {copiado === p.id ? "copiado" : "copiar mensagem"}
          </button>
        </div>
      ))}
    </div>
  );
}

function dataCurta(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function Campo({
  rotulo,
  valor,
  aoMudar,
  longo = false,
}: {
  rotulo: string;
  valor: string;
  aoMudar: (v: string) => void;
  longo?: boolean;
}) {
  return (
    <div className="campo">
      <label>{rotulo}</label>
      {longo ? (
        <textarea value={valor} rows={3} onChange={(e) => aoMudar(e.target.value)} />
      ) : (
        <input value={valor} onChange={(e) => aoMudar(e.target.value)} />
      )}
    </div>
  );
}

function Barra({ salvar, salvando }: { salvar: () => void; salvando: boolean }) {
  return (
    <div className="painel-barra">
      <button className="botao acento" onClick={salvar} disabled={salvando}>
        {salvando ? "salvando…" : "salvar e publicar"}
      </button>
      <span className="fraco" style={{ fontSize: "0.78rem" }}>
        vale na hora para todo visitante do site
      </span>
    </div>
  );
}

function Sair() {
  const [indo, setIndo] = useState(false);
  return (
    <button
      className="botao fantasma pequeno"
      disabled={indo}
      onClick={async () => {
        setIndo(true);
        await fetch("/api/painel/sair", { method: "POST" });
        window.location.href = "/";
      }}
    >
      <IconeFechar tamanho={14} /> sair
    </button>
  );
}

/** Categorização: o painel também deixa mexer nas categorias (dentro de serviços). */
export function CategoriasDoPainel({
  categorias,
  aoMudar,
}: {
  categorias: Categoria[];
  aoMudar: (c: Categoria[]) => void;
}) {
  return (
    <div className="painel-campos">
      {categorias.map((c, i) => (
        <div className="linha" key={c.id} style={{ gap: "0.4rem" }}>
          <input
            value={c.nome}
            onChange={(e) => aoMudar(categorias.map((x, k) => (k === i ? { ...x, nome: e.target.value } : x)))}
            aria-label={`nome da categoria ${i + 1}`}
          />
          <button className="botao fantasma pequeno" onClick={() => aoMudar(categorias.filter((_, k) => k !== i))} aria-label="apagar categoria">
            <IconeLixeira tamanho={14} />
          </button>
        </div>
      ))}
      <button
        className="botao claro pequeno"
        onClick={() => aoMudar([...categorias, { id: novoId("cat"), nome: "nova categoria", descricao: "", ordem: categorias.length }])}
      >
        <IconeMais tamanho={14} /> adicionar categoria
      </button>
      <button className="botao pequeno" onClick={() => salvarCategorias(categorias)}>
        <IconeCheck tamanho={14} /> salvar categorias
      </button>
    </div>
  );
}

async function salvarCategorias(categorias: Categoria[]) {
  await fetch("/api/painel/salvar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ parte: "categorias", dados: categorias }),
  });
  window.location.reload();
}
