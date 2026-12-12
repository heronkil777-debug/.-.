/* O conteúdo do site: busca no banco e cai para o conteúdo semeado quando o
   banco está vazio. Tudo passa por aqui para o site nunca abrir em branco. */

import { buscar, configurado, urlDaImagem } from "./servidor/supa";
import {
  CATEGORIAS_INICIAIS,
  GALERIA_INICIAL,
  PACOTES_INICIAIS,
  PAGAMENTO_INICIAL,
  PERFIL_INICIAL,
  SERVICOS_INICIAIS,
  type Categoria,
  type Galeria,
  type Pacote,
  type Pagamento,
  type Pedido,
  type Perfil,
  type Servico,
  fonteValida,
  paletaValida,
} from "./conteudo";

export type Conteudo = {
  perfil: Perfil;
  categorias: Categoria[];
  servicos: Servico[];
  pacotes: Pacote[];
  pagamento: Pagamento;
  galeria: Galeria[];
  /** true quando veio do banco (o painel já foi usado ao menos uma vez) */
  doBanco: boolean;
};

type LinhaServico = {
  id: string;
  categoria: string;
  nome: string;
  preco: number;
  descricao: string;
  imagem: string;
  ordem: number;
};

export const semente = (): Conteudo => ({
  perfil: PERFIL_INICIAL,
  categorias: CATEGORIAS_INICIAIS,
  servicos: SERVICOS_INICIAIS.map((s, i) => ({
    ...s,
    id: `semente-${i}`,
    imagem: "",
    ordem: i,
  })),
  pacotes: PACOTES_INICIAIS.map((p) => ({ ...p, imagem: "" })),
  pagamento: PAGAMENTO_INICIAL,
  galeria: GALERIA_INICIAL.map((g, i) => ({ ...g, id: `g-${i}` })),
  doBanco: false,
});

function numero(v: unknown, padrao = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : padrao;
}

/** Normaliza o que veio do banco para o formato que as telas usam. */
function arrumarServico(l: LinhaServico): Servico {
  return {
    id: String(l.id),
    categoria: String(l.categoria ?? ""),
    nome: String(l.nome ?? ""),
    preco: numero(l.preco),
    descricao: String(l.descricao ?? ""),
    imagem: urlDaImagem(String(l.imagem ?? "")),
    ordem: numero(l.ordem),
  };
}

export async function lerConteudo(): Promise<Conteudo> {
  if (!configurado) return semente();

  try {
    const [perfil, categorias, servicos, pacotes, pagamento, galeria] = await Promise.all([
      buscar<Record<string, unknown>>("site_perfil?select=*&id=eq.1"),
      buscar<Record<string, unknown>>("site_categoria?select=*&order=ordem.asc"),
      buscar<LinhaServico>("site_servico?select=*&order=ordem.asc"),
      buscar<Record<string, unknown>>("site_pacote?select=*&order=ordem.asc"),
      buscar<Record<string, unknown>>("site_pagamento?select=*&id=eq.1"),
      buscar<Record<string, unknown>>("site_galeria?select=*&order=ordem.asc"),
    ]);

    // nenhuma tabela preenchida = site novo, ainda com a semente
    if (!perfil.length && !categorias.length && !servicos.length) return semente();

    const p = perfil[0] ?? {};
    const pg = pagamento[0] ?? {};

    return {
      perfil: {
        nome: String(p.nome ?? PERFIL_INICIAL.nome),
        titulo: String(p.titulo ?? PERFIL_INICIAL.titulo),
        bio: String(p.bio ?? PERFIL_INICIAL.bio),
        estilo: String(p.estilo ?? PERFIL_INICIAL.estilo),
        discord: String(p.discord ?? ""),
        discordNome: String(p.discord_nome ?? ""),
        tiktok: String(p.tiktok ?? ""),
        tiktokNome: String(p.tiktok_nome ?? ""),
        email: String(p.email ?? ""),
        foto: urlDaImagem(String(p.foto ?? "")),
        logo: urlDaImagem(String(p.logo ?? "")),
        tema: p.tema === "escuro" ? "escuro" : "claro",
        fonte: fonteValida(p.fonte),
        paleta: paletaValida(p.paleta),
      },
      categorias: categorias.map((c, i) => ({
        id: String(c.id ?? `cat-${i}`),
        nome: String(c.nome ?? ""),
        descricao: String(c.descricao ?? ""),
        ordem: numero(c.ordem, i),
      })),
      servicos: servicos.map(arrumarServico),
      pacotes: pacotes.map((x, i) => ({
        id: String(x.id ?? `p-${i}`),
        nome: String(x.nome ?? ""),
        preco: numero(x.preco),
        resumo: String(x.resumo ?? ""),
        itens: Array.isArray(x.itens) ? (x.itens as string[]) : [],
        inclui: Array.isArray(x.inclui) ? (x.inclui as string[]) : [],
        imagem: urlDaImagem(String(x.imagem ?? "")),
        destaque: Boolean(x.destaque),
        ordem: numero(x.ordem, i),
      })),
      pagamento: {
        titular: String(pg.titular ?? PAGAMENTO_INICIAL.titular),
        chave: String(pg.chave ?? PAGAMENTO_INICIAL.chave),
        tipoChave: String(pg.tipo_chave ?? PAGAMENTO_INICIAL.tipoChave),
        qr: urlDaImagem(String(pg.qr ?? "")),
        instrucoes: String(pg.instrucoes ?? PAGAMENTO_INICIAL.instrucoes),
        condicoes: Array.isArray(pg.condicoes)
          ? (pg.condicoes as string[])
          : PAGAMENTO_INICIAL.condicoes,
      },
      galeria: galeria.map((g, i) => ({
        id: String(g.id ?? `g-${i}`),
        imagem: urlDaImagem(String(g.imagem ?? "")),
        titulo: String(g.titulo ?? ""),
        descricao: String(g.descricao ?? ""),
        categoria: String(g.categoria ?? ""),
        ordem: numero(g.ordem, i),
      })),
      doBanco: true,
    };
  } catch {
    // banco fora do ar não pode derrubar a vitrine: mostra a semente
    return semente();
  }
}

/** Os pedidos recebidos, para a aba "Pedidos" do painel. Nunca quebra a página:
    se o banco não responder, o painel abre sem a lista. */
export async function lerPedidos(limite = 40): Promise<Pedido[]> {
  if (!configurado) return [];
  try {
    const linhas = await buscar<{
      id: string;
      pacote: string | null;
      escolhidos: unknown;
      total: number;
      mensagem: string;
      criado_em: string;
    }>(`site_pedido?select=*&order=criado_em.desc&limit=${limite}`);
    return linhas.map((l) => ({
      id: String(l.id),
      pacote: String(l.pacote ?? ""),
      escolhidos: Array.isArray(l.escolhidos) ? (l.escolhidos as string[]) : [],
      total: numero(l.total),
      mensagem: String(l.mensagem ?? ""),
      criadoEm: String(l.criado_em ?? ""),
    }));
  } catch {
    return [];
  }
}
