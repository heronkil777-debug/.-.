# MESA

Caderno de degustação de café. Cada prova vira uma ficha com nota na escala
SCA (0–100), decomposta em cinco atributos, com o preparo registrado junto.

**Stack:** Next.js 16 (App Router) · TypeScript · Supabase (Postgres 17) · Vercel
**Sem** framework de CSS, sem ORM, sem chave secreta no front-end.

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
