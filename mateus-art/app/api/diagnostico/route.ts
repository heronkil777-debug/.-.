import { buscar, configurado } from "@/lib/servidor/supa";

/** Diagnóstico do banco: diz, sem expor chave, se o site está lendo o Supabase. */
export async function GET() {
  const base = { configurado, projeto: (process.env.SUPABASE_URL ?? "").replace(/^https:\/\/([^.]+)\..*$/, "$1") };
  if (!configurado) return Response.json({ ...base, ok: false, erro: "faltam variáveis" });

  const tentativas: Record<string, unknown> = {};
  for (const [nome, caminho] of [
    ["servicos", "site_servico?select=id&limit=1"],
    ["perfil", "site_perfil?select=id&limit=1"],
    ["galeria", "site_galeria?select=id&limit=1"],
  ] as const) {
    try {
      const linhas = await buscar(caminho);
      tentativas[nome] = { ok: true, linhas: linhas.length };
    } catch (e) {
      tentativas[nome] = { ok: false, erro: (e as Error).message.slice(0, 200) };
    }
  }
  return Response.json({ ...base, ok: Object.values(tentativas).every((t) => (t as { ok: boolean }).ok), tentativas });
}
