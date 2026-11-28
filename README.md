# MESA

Caderno de degustação de café. Cada prova vira uma ficha com nota na escala
SCA (0–100), decomposta em cinco atributos, com o preparo registrado junto.

**Stack:** Next.js 16 (App Router) · TypeScript · Supabase (Postgres 17) · Vercel
**Sem** framework de CSS, sem ORM, sem chave secreta no front-end.

## Onde está

| Peça | Endereço |
| --- | --- |
| Site | **[mesa-taupe.vercel.app](https://mesa-taupe.vercel.app)** |
| Banco | Supabase `xefgngdhjciuzfzqeomz` (Postgres 17, us-east-1) |
| Planilha | [MESA — provas de café](https://docs.google.com/spreadsheets/d/1acOfJsfqLScs-LS_TttzjbKMQUZADbVoSP2eVyrbTDQ/edit) |
| Notion | [MESA — caderno de degustação](https://app.notion.com/p/MESA-caderno-de-degusta-o-4261a5b668c1817892aad19ff43bfb6b) |
| Linear | projeto `MESA`, issues ARE-5 a ARE-9 (todas concluídas) |

## Como sei que o banco funciona de verdade

O ambiente onde o código foi escrito não tem saída de rede para `*.supabase.co`,
então localmente o app cai no espelho do seed. A verificação real roda no build
da Vercel (`scripts/verificar-banco.mjs`) e fica registrada no log:

```
[verificar-banco] ✓ 200 em 142 ms
    88   Caparaó Geisha (Sítio Canaã) · v60
    87.6 Reserva do Vale (Sítio Serra Alta) · v60
    87.2 Caparaó Geisha (Sítio Canaã) · sifao
[verificar-banco] escrita com chave publicável: HTTP 401 ✓ negada (esperado)
```

Mesma chave, mesmo endpoint, mesma query que o site usa em produção. E a
tentativa de escrita negada é o RLS fazendo o trabalho.

Esse log é do deploy `dpl_2wMxwvu1a5gydB1YkSr5FcKFzHbv` (commit `7507450`),
o mesmo que serve `mesa-taupe.vercel.app` hoje.

---

## Por que assim

A nota não é opinião: é escala pública. Cinco atributos de 0 a 10, média × 10 =
pontuação SCA. Isso permite comparar provas entre si, entre pessoas e ao longo
do tempo — e é o que faz o site ser ferramenta, não vitrine.

O preparo (dose, água, temperatura, tempo, moagem) fica na mesma ficha porque a
mesma nota com ratio diferente é outro café.

## Como a segurança funciona

O site usa **apenas a chave publicável** do Supabase — ela vai para o navegador
e isso é intencional. O que protege os dados é Row Level Security:

| Papel | select | insert / update / delete |
| --- | --- | --- |
| `anon` (navegador) | ✅ liberado | ❌ revogado |
| `service_role` (seu painel) | ✅ | ✅ |

Nenhuma chave secreta existe neste repositório.

## Modelo de dados

```
produtores ──< lotes ──< provas
```

- `produtores` — nome, região, estado, altitude
- `lotes` — variedade, processo, torra, safra
- `provas` — método, dose, água, temperatura, tempo, moagem, 5 notas
- `total` — coluna gerada (`generated always as ... stored`): média das 5 notas × 10
- `ratio` — coluna gerada: `agua_ml / dose_g`

O site lê a view `vw_provas`, que junta as três tabelas.

## Rodar local

```bash
npm install
cp .env.example .env.local   # preencha URL e chave publishable
npm run dev                  # http://localhost:3000
```

Sem `.env.local` o site sobe e mostra um aviso — não quebra.

## Banco

As migrations ficam em `supabase/migrations/`:

```bash
# no SQL Editor do painel Supabase, nesta ordem:
# 0001_schema.sql   tabelas, view, RLS
# 0002_seed.sql     6 produtores, 8 lotes, 11 provas
```

## Deploy

Projeto na Vercel apontando para este repositório. Variáveis de ambiente:

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

## Rotas

| Rota | O que é |
| --- | --- |
| `/` | lista de provas, filtro por método |
| `/prova/[id]` | ficha completa: perfil, preparo, comentário |
| `/sobre` | método de avaliação e faixas de nota |

## Licença

MIT
