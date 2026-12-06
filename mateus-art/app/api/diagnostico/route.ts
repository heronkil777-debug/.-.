import { lerConteudo } from "@/lib/dados";
import { estaLogado } from "@/lib/sessao";
import { buscar, configurado } from "@/lib/servidor/supa";

/**
 * Diagnóstico do banco: diz, sem expor chave, se o site está lendo o Supabase.
 * É uma ferramenta de manutenção, não uma página pública: exige a mesma sessão
 * do painel. Sem login devolve 401 e NADA de conteúdo.
 */
export async function GET() {
  if (!(await estaLogado())) {
    return Response.json(
      { erro: "Entre no painel para ver o diagnóstico." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const base = { configurado, projeto: (process.env.SUPABASE_URL ?? "").replace(/^https:\/\/([^.]+)\..*$/, "$1") };
  if (!configurado) return Response.json({ ...base, ok: false, erro: "faltam variáveis" });

  const consultas: Record<string, unknown> = {};
  for (const [nome, caminho] of [
    ["servicos", "site_servico?select=*&order=ordem.asc"],
    ["perfil", "site_perfil?select=*&id=eq.1"],
    ["categorias", "site_categoria?select=*&order=ordem.asc"],
    ["pacotes", "site_pacote?select=*&order=ordem.asc"],
    ["pagamento", "site_pagamento?select=*&id=eq.1"],
    ["galeria", "site_galeria?select=*&order=ordem.asc"],
  ] as const) {
    try {
      const linhas = await buscar(caminho);
      consultas[nome] = { ok: true, linhas: linhas.length };
    } catch (e) {
      consultas[nome] = { ok: false, erro: (e as Error).message.slice(0, 300) };
    }
  }

  // o caminho exato que as páginas usam
  let conteudo: Record<string, unknown>;
  try {
    const c = await lerConteudo();
    conteudo = {
      ok: true,
      doBanco: c.doBanco,
      servicos: c.servicos.length,
      primeiroPreco: c.servicos[0]?.preco ?? null,
      primeiroNome: c.servicos[0]?.nome ?? null,
      categorias: c.categorias.length,
      galeria: c.galeria.length,
      nome: c.perfil.nome,
    };
  } catch (e) {
    conteudo = { ok: false, erro: (e as Error).message.slice(0, 400) };
  }

  return Response.json(
    { ...base, consultas, conteudo },
    { headers: { "Cache-Control": "no-store" } },
  );
}
