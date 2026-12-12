import { estaLogado } from "@/lib/sessao";
import { alterar, apagar, configurado, inserir, substituir } from "@/lib/servidor/supa";
import { dinheiro, precoDigitado } from "@/lib/pedido";
import { fonteValida, paletaValida } from "@/lib/conteudo";

/* Salvar o conteúdo do site pelo painel.
   O painel manda o estado inteiro de uma seção; a rota traduz e grava.
   Aceita tanto o formato do painel (números já parseados) quanto texto. */

type Corpo = {
  parte?: "perfil" | "servicos" | "pacotes" | "pagamento" | "galeria" | "categorias";
  dados?: unknown;
};

const texto = (v: unknown) => String(v ?? "").trim();

async function exigirLogin() {
  return estaLogado();
}

export async function POST(req: Request) {
  if (!(await exigirLogin())) return Response.json({ erro: "Entre no painel." }, { status: 401 });
  if (!configurado) {
    return Response.json(
      { erro: "Banco não configurado: faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY." },
      { status: 500 },
    );
  }

  const corpo = (await req.json().catch(() => ({}))) as Corpo;
  const parte = corpo.parte;
  const dados = corpo.dados;

  try {
    if (parte === "perfil") {
      const p = (dados ?? {}) as Record<string, unknown>;
      const linha = {
        id: 1,
        nome: texto(p.nome),
        titulo: texto(p.titulo),
        bio: texto(p.bio),
        estilo: texto(p.estilo),
        discord: texto(p.discord),
        discord_nome: texto(p.discordNome),
        tiktok: texto(p.tiktok),
        tiktok_nome: texto(p.tiktokNome),
        email: texto(p.email),
        foto: texto(p.foto),
        logo: texto(p.logo),
        tema: p.tema === "escuro" ? "escuro" : "claro",
        fonte: fonteValida(p.fonte),
        paleta: paletaValida(p.paleta),
      };
      const existe = await alterar("site_perfil", "id=eq.1", linha);
      if (!existe || (Array.isArray(existe) && existe.length === 0)) {
        await inserir("site_perfil", linha);
      }
      return Response.json({ ok: true });
    }

    if (parte === "categorias") {
      const lista = Array.isArray(dados) ? dados : [];
      await substituir(
        "site_categoria",
        "id=not.is.null",
        lista.map((c, i) => {
          const x = c as Record<string, unknown>;
          return {
            id: texto(x.id) || `cat-${Date.now()}-${i}`,
            nome: texto(x.nome),
            descricao: texto(x.descricao),
            ordem: i,
          };
        }),
      );
      return Response.json({ ok: true });
    }

    if (parte === "servicos") {
      const lista = Array.isArray(dados) ? dados : [];
      for (const item of lista) {
        const x = item as Record<string, unknown>;
        if (!texto(x.nome)) {
          return Response.json({ erro: "Todo serviço precisa de um nome." }, { status: 400 });
        }
      }
      await substituir(
        "site_servico",
        "id=not.is.null",
        lista.map((s, i) => {
          const x = s as Record<string, unknown>;
          const preco =
            typeof x.preco === "number" ? x.preco : precoDigitado(String(x.preco ?? ""));
          return {
            id: texto(x.id) || `serv-${Date.now()}-${i}`,
            categoria: texto(x.categoria),
            nome: texto(x.nome),
            preco,
            descricao: texto(x.descricao),
            imagem: texto(x.imagem),
            ordem: i,
          };
        }),
      );
      return Response.json({ ok: true, total: lista.length });
    }

    if (parte === "pacotes") {
      const lista = Array.isArray(dados) ? dados : [];
      await substituir(
        "site_pacote",
        "id=not.is.null",
        lista.map((p, i) => {
          const x = p as Record<string, unknown>;
          const preco = typeof x.preco === "number" ? x.preco : precoDigitado(String(x.preco ?? ""));
          return {
            id: texto(x.id) || `pac-${Date.now()}-${i}`,
            nome: texto(x.nome),
            preco,
            resumo: texto(x.resumo),
            itens: Array.isArray(x.itens) ? x.itens.map(texto) : [],
            inclui: Array.isArray(x.inclui) ? x.inclui.map(texto) : [],
            imagem: texto(x.imagem),
            destaque: Boolean(x.destaque),
            ordem: i,
          };
        }),
      );
      return Response.json({ ok: true, total: lista.length });
    }

    if (parte === "pagamento") {
      const p = (dados ?? {}) as Record<string, unknown>;
      const linha = {
        id: 1,
        titular: texto(p.titular),
        chave: texto(p.chave),
        tipo_chave: texto(p.tipoChave),
        qr: texto(p.qr),
        instrucoes: texto(p.instrucoes),
        condicoes: Array.isArray(p.condicoes) ? p.condicoes.map(texto) : [],
      };
      const existe = await alterar("site_pagamento", "id=eq.1", linha);
      if (!existe || (Array.isArray(existe) && existe.length === 0)) {
        await inserir("site_pagamento", linha);
      }
      return Response.json({ ok: true });
    }

    if (parte === "galeria") {
      const lista = Array.isArray(dados) ? dados : [];
      await substituir(
        "site_galeria",
        "id=not.is.null",
        lista.map((g, i) => {
          const x = g as Record<string, unknown>;
          return {
            id: texto(x.id) || `art-${Date.now()}-${i}`,
            imagem: texto(x.imagem),
            titulo: texto(x.titulo),
            descricao: texto(x.descricao),
            categoria: texto(x.categoria),
            ordem: i,
          };
        }),
      );
      return Response.json({ ok: true, total: lista.length });
    }

    return Response.json({ erro: "Parte desconhecida." }, { status: 400 });
  } catch (e) {
    return Response.json({ erro: (e as Error).message }, { status: 500 });
  }
}

/** Apagar uma arte da galeria (o painel usa quando remove do portfólio). */
export async function DELETE(req: Request) {
  if (!(await exigirLogin())) return Response.json({ erro: "Entre no painel." }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return Response.json({ erro: "Falta o id." }, { status: 400 });
  try {
    await apagar("site_galeria", `id=eq.${encodeURIComponent(id)}`);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ erro: (e as Error).message }, { status: 500 });
  }
}

/** Resumo para a tela de pagamento do painel conferir a conta. */
export async function GET() {
  if (!(await exigirLogin())) return Response.json({ erro: "Entre no painel." }, { status: 401 });
  return Response.json({ ok: true, exemplo: dinheiro(120) });
}
