/* Teste das rotas protegidas, contra o build de produção rodando de verdade.
 *
 * O que ele prova:
 *   1. /api/diagnostico SEM login devolve 401 e não vaza nada do banco
 *      (nem projeto, nem contagem de tabela, nem preço).
 *   2. Senha errada não entra (401), e a resposta não traz cookie de sessão.
 *   3. Senha certa entra, e AÍ o diagnóstico responde 200 com o conteúdo.
 *   4. O cookie é httpOnly e o diagnóstico não fica em cache público.
 *   5. Sem cookie não dá para forjar sessão: um cookie inventado dá 401.
 *
 * Uso (o servidor precisa estar no ar):
 *   ADMIN_SENHA='...' node --experimental-strip-types lib/rotas.test.mts
 *   ADMIN_SENHA='...' BASE=http://127.0.0.1:3940 node --experimental-strip-types lib/rotas.test.mts
 */

// @ts-nocheck

const BASE = (process.env.BASE ?? "http://127.0.0.1:3940").replace(/\/+$/, "");
const SENHA = process.env.ADMIN_SENHA ?? "";
/** senha com cara de antiga, para provar que a troca valeu */
const SENHA_VELHA = process.env.SENHA_VELHA ?? "mateus2026";
/** quantos serviços o catálogo tem, no banco e na semente */
const SERVICOS_ESPERADOS = Number(process.env.SERVICOS_ESPERADOS ?? 24);

let total = 0;
let falhas = 0;

function ok(nome: string, condicao: boolean, extra = ""): void {
  total += 1;
  if (!condicao) falhas += 1;
  const marca = condicao ? "ok  " : "FALHA";
  console.log(`${marca}  ${nome}${extra ? ` — ${extra}` : ""}`);
}

const jarro: string[] = [];

async function pedir(
  caminho: string,
  opcoes: RequestInit & { semCookie?: boolean } = {},
): Promise<Response> {
  const { semCookie, ...resto } = opcoes;
  const r = await fetch(BASE + caminho, {
    ...resto,
    headers: { ...(opcoes.headers as Record<string, string>), ...(semCookie ? {} : { cookie: jarro.join("; ") }) },
    redirect: "manual",
  });
  for (const c of r.headers.getSetCookie?.() ?? []) jarro.push(c.split(";")[0]);
  return r;
}

async function corpoTexto(r: Response): Promise<string> {
  return (await r.text()).slice(0, 4000);
}

/* ---------------- 0. o servidor está no ar ---------------- */
{
  const r = await pedir("/", { semCookie: true });
  ok("servidor respondeu (build de produção no ar)", r.status === 200, `status ${r.status}`);
}

/* ---------------- 1. diagnóstico sem login ---------------- */
{
  jarro.length = 0; // visita anônima
  const r = await pedir("/api/diagnostico", { semCookie: true });
  const corpo = await corpoTexto(r);
  ok("sem login, /api/diagnostico devolve 401", r.status === 401, `status ${r.status}`);

  // nada de dado do banco na resposta
  ok("401 não traz o ref do projeto Supabase", !corpo.includes("xefgngdhjciuzfzqeomz"), corpo.slice(0, 80));
  ok("401 não traz contagem de tabelas", !/"linhas"/.test(corpo) && !/"consultas"/.test(corpo));
  ok("401 não traz preço nem nome do perfil", !/"primeiroPreco"/.test(corpo) && !/"Mateus"/.test(corpo));
  ok("401 explica o que fazer", /painel|entre/i.test(corpo), corpo.slice(0, 90));

  const cache = r.headers.get("cache-control") ?? "";
  ok("401 não vai para cache público", !/public/i.test(cache), `cache-control: ${cache || "(vazio)"}`);
}

/* ---------------- 2. cookie inventado não vale ---------------- */
{
  const quando = String(Date.now());
  const r = await fetch(`${BASE}/api/diagnostico`, {
    headers: { cookie: `artista=${quando}.${"a".repeat(64)}` },
    redirect: "manual",
  });
  ok("cookie forjado devolve 401", r.status === 401, `status ${r.status}`);
}

/* ---------------- 3. senha errada ---------------- */
{
  jarro.length = 0;
  const r = await pedir("/api/painel/entrar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ senha: "senha-que-nao-existe" }),
    semCookie: true,
  });
  ok("senha errada não entra", r.status === 401, `status ${r.status}`);
  ok("senha errada não me dá cookie de sessão", jarro.length === 0, `${jarro.length} cookie(s)`);
}

/* ---------------- 4. a senha antiga não abre mais ---------------- */
{
  jarro.length = 0;
  const r = await pedir("/api/painel/entrar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ senha: SENHA_VELHA }),
    semCookie: true,
  });
  ok(`a senha antiga ("${SENHA_VELHA}") está morta`, r.status === 401, `status ${r.status}`);
}

/* ---------------- 5. senha certa ---------------- */
if (!SENHA) {
  ok("ADMIN_SENHA do teste não veio no ambiente", false);
} else {
  jarro.length = 0;
  const r = await pedir("/api/painel/entrar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ senha: SENHA }),
    semCookie: true,
  });
  ok("senha certa entra", r.status === 200, `status ${r.status}`);

  const cru = (r.headers.getSetCookie?.() ?? []).join(" | ");
  ok("a sessão vem em cookie httpOnly", /httponly/i.test(cru), cru.slice(0, 90));
  ok("a sessão não vem no corpo da resposta", !/artista=/.test(await corpoTexto(r.clone())));

  const d = await pedir("/api/diagnostico");
  const texto = await corpoTexto(d);
  ok("logado, o diagnóstico responde 200", d.status === 200, `status ${d.status}`);

  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(texto) as Record<string, unknown>;
  } catch {
    /* fica vazio; o teste abaixo acusa */
  }
  ok("logado, o diagnóstico traz as consultas", Boolean(json.consultas), texto.slice(0, 90));

  const conteudo = (json.conteudo ?? {}) as { servicos?: number; nome?: string; primeirosServicos?: unknown };
  ok(
    "o diagnóstico lê o banco ou cai para a semente (nunca quebra)",
    typeof conteudo.servicos === "number" && conteudo.servicos > 0,
    `serviços: ${conteudo.servicos}`,
  );
  ok(
    "a contagem bate com o catálogo conhecido",
    conteudo.servicos === SERVICOS_ESPERADOS,
    `serviços: ${conteudo.servicos} (esperado: ${SERVICOS_ESPERADOS})`,
  );
}

/* ---------------- 6. rotas do painel continuam fechadas ---------------- */
{
  jarro.length = 0;
  const salvar = await pedir("/api/painel/salvar", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ parte: "perfil", dados: { nome: "intruso" } }),
    semCookie: true,
  });
  ok("salvar sem login devolve 401", salvar.status === 401, `status ${salvar.status}`);

  const imagem = await pedir("/api/painel/imagem", { method: "POST", body: new FormData(), semCookie: true });
  ok("upload sem login devolve 401", imagem.status === 401, `status ${imagem.status}`);
}

console.log("");
if (falhas) {
  console.log(`${falhas} de ${total} FALHARAM`);
  process.exit(1);
}
console.log(`TUDO CERTO — ${total} verificações`);
