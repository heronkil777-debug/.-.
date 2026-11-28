#!/usr/bin/env node
/**
 * Roda no build da Vercel, antes do `next build`.
 *
 * Existe por um motivo específico: o ambiente de desenvolvimento onde o código
 * foi escrito não tem saída de rede para *.supabase.co, então lá o app só
 * consegue cair no espelho local. Aqui, no build da Vercel, a chamada é real —
 * e o resultado fica registrado no log do build. É a verificação honesta:
 * mesma chave, mesmo endpoint, mesma query que o site usa em produção.
 *
 * Não derruba o build se falhar: só avisa. Build que passa com o banco fora
 * seria pior — preferimos o log explícito.
 */

const URL_BASE = process.env.NEXT_PUBLIC_SUPABASE_URL;
const CHAVE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

function abortar(motivo) {
  console.log(`\n[verificar-banco] ✗ ${motivo}\n`);
  process.exit(0);
}

if (!URL_BASE || !CHAVE) {
  abortar("variáveis de ambiente ausentes neste ambiente de build");
}

console.log(`[verificar-banco] alvo: ${URL_BASE}`);

try {
  // 1. a view responde para a chave publishable?
  const t0 = Date.now();
  const resposta = await fetch(
    `${URL_BASE}/rest/v1/vw_provas?select=lote,metodo,total,produtor&order=total.desc&limit=3`,
    {
      headers: {
        apikey: CHAVE,
        Authorization: `Bearer ${CHAVE}`,
        Accept: "application/json",
      },
    }
  );
  const ms = Date.now() - t0;

  if (!resposta.ok) {
    abortar(`HTTP ${resposta.status} — ${(await resposta.text()).slice(0, 200)}`);
  }

  const provas = await resposta.json();
  console.log(`[verificar-banco] ✓ ${resposta.status} em ${ms} ms`);
  console.log(`[verificar-banco] top ${provas.length}:`);
  for (const p of provas) {
    console.log(`    ${p.total}  ${p.lote} (${p.produtor}) · ${p.metodo}`);
  }

  // 2. a escrita está realmente bloqueada para esta chave?
  const tentativa = await fetch(`${URL_BASE}/rest/v1/produtores`, {
    method: "POST",
    headers: {
      apikey: CHAVE,
      Authorization: `Bearer ${CHAVE}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ nome: "teste-de-seguranca", regiao: "x", estado: "MG" }),
  });

  console.log(
    `[verificar-banco] escrita com chave publicável: HTTP ${tentativa.status} ` +
      (tentativa.ok
        ? "⚠️ PERMITIDA — o RLS não está protegendo!"
        : "✓ negada (esperado)")
  );
} catch (e) {
  abortar(`erro de rede: ${e instanceof Error ? e.message : String(e)}`);
}
