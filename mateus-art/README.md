# Site de comissões — Mateus (arte mangá/anime)

Catálogo interativo de comissões com montagem de pedido, cálculo automático,
gerador de mensagem, portfólio e painel do artista.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Supabase (REST + Storage) · CSS próprio

## No ar

- Site: https://site-mateus-arte.vercel.app
- Painel: https://site-mateus-arte.vercel.app/painel (senha em `ADMIN_SENHA`)
- Conferir se o site está lendo o banco: https://site-mateus-arte.vercel.app/api/diagnostico

Projeto Vercel `site-mateus-arte` (root `mateus-art`), banco no projeto Supabase
`xefgngdhjciuzfzqeomz` (tabelas `site_*`, balde público `arte`).

## Rodar

```bash
npm install
npm run dev        # http://localhost:3900
npm run build && npm start
```

## Configuração

Copie `.env.example` para `.env.local`:

| variável | para quê |
|---|---|
| `SUPABASE_URL` | URL do projeto Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | chave secreta — só no servidor |
| `ADMIN_SENHA` | senha do painel `/painel` |
| `SITE_URL` | (opcional) URL pública, para o preview de link |

Passo a passo completo: `banco/LEIA-ME-BANCO.txt`.
SQL das tabelas + conteúdo inicial: `banco/esquema.sql`.

## Testes

```bash
node --experimental-strip-types lib/pedido.test.ts   # 36 asserções da conta
npm run typecheck
```

## Estrutura

```
app/
  page.tsx              apresentação
  comissoes/            catálogo com efeito de foco
  pacotes/              os três pacotes
  montar/               montagem + cálculo + mensagem
  portfolio/            galeria
  pagamento/            Pix e condições
  contato/              Discord e TikTok
  painel/               área do artista (senha): perfil, serviços, categorias,
                        pacotes, portfólio, pagamento e pedidos recebidos
  api/painel/           entrar, sair, salvar, imagem
  api/pedido/           registro do pedido
  img/[...caminho]/     ponte para as imagens do balde
lib/
  conteudo.ts           tipos + conteúdo semente
  dados.ts              leitura do banco (com queda para a semente)
  pedido.ts             a conta do pedido (puro, testável)
  sessao.ts             senha do painel (HMAC no cookie)
  servidor/supa.ts      REST + storage do Supabase
  vista/                componentes de tela
banco/
  esquema.sql           tabelas + conteúdo inicial
  LEIA-ME-BANCO.txt     configuração do Supabase
```
