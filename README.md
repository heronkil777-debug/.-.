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
| Linear | projeto `MESA`, issues ARE-5 a ARE-10 (todas concluídas) |

## Como sei que o banco funciona de verdade

O ambiente onde o código foi escrito não tem saída de rede para `*.supabase.co`,
então localmente o app cai no espelho do seed. A verificação real roda no build
da Vercel (`scripts/verificar-banco.mjs`) e fica registrada no log:

```
[verificar-banco] ✓ 200 em 114 ms
    88   Caparaó Geisha (Sítio Canaã) · v60
    87.6 Reserva do Vale (Sítio Serra Alta) · v60
    87.2 Caparaó Geisha (Sítio Canaã) · sifao
[verificar-banco] escrita com chave publicável: HTTP 401 ✓ negada (esperado)
```

Mesma chave, mesmo endpoint, mesma query que o site usa em produção. E a
tentativa de escrita negada é o RLS fazendo o trabalho.

Esse log é do deploy `dpl_4quGpag7a8C2YpFPpYUYe38cbfrD` (commit `e557fed`),
o mesmo que serve `mesa-taupe.vercel.app` hoje.

---

## A camada de experiência

O site não é um documento estático. O que rola por baixo:

| Peça | O que faz | Onde |
| --- | --- | --- |
| Lenis | scroll com inércia e âncoras suaves | `components/provedor-experiencia.tsx` |
| IntersectionObserver | o que entra na janela sobe, sai do borrão, em cascata | mesma |
| Vidro líquido | tinta + frost + aro especular + reflexo diagonal | `globals.css` seção 4 |
| Aurora | lima e água atrás do vidro, à deriva lenta | seção 3 |
| Refração | `feDisplacementMap` dobrando a borda (Chromium) | `components/filtro-liquido.tsx` |
| Fio de progresso | 2px no topo, escala com o scroll | `globals.css` |
| Nota animada | a nota se conta sozinha ao aparecer | `components/nota-animada.tsx` |
| Arco da nota | traçado do arco no detalhe | `app/prova/[id]/page.tsx` |
| Transição de página | `app/template.tsx` remonta a cada rota | `app/template.tsx` |
| Altímetro | régua 74–90 na capa com a melhor nota marcada | `components/altimetro.tsx` |

Duas decisões que valem registro, porque são onde esse tipo de camada
costuma quebrar:

**Sem JS, nada fica invisível.** O `<html>` recebe `.js` num script inline
antes da primeira pintura. O CSS só esconde o que vai surgir quando `.js`
existe. Sem JavaScript, a página aparece inteira — e nunca há flash.

**Vidro não recebe `filter` na animação.** `filter` cria um *backdrop root*,
e o `backdrop-filter` do próprio elemento passa a amostrar um recorte vazio —
o vidro vira um retângulo chapado. Por isso os elementos de vidro surgem com
`data-surgir="seco"`: opacidade e deslocamento, sem borrão de entrada.

Tudo isso respeita `prefers-reduced-motion` e `prefers-reduced-transparency`.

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

Nove rotas, todas lendo a mesma view `vw_provas` — nenhuma inventa dado.

| Rota | O que é |
| --- | --- |
| `/` | capa com o altímetro, lista de provas, filtro por método |
| `/prova/[id]` | ficha completa, nota em sangria, perfil, preparo, comentário |
| `/ranking` | ordem por nota, barra relativa ao topo, filtro por método |
| `/produtores` | grade de sítios com média, região e altitude |
| `/produtores/[slug]` | as provas de um produtor, ordenadas |
| `/metodos` | média, piso e teto por método + faixa de dispersão |
| `/diario` | o arquivo em ordem de data, com o comentário de cada prova |
| `/plano` | plano sensorial em SVG, eixos escolhidos, médias como quadrante |
| `/comparar` | duas provas lado a lado, atributo por atributo |
| `/sobre` | método de avaliação e faixas de nota |

### Onde o vidro aparece

Só em superfície de controle, como o iOS faz com barras e botões — nunca
vestindo texto ou cartão de dado. No CSS servido são três seletores:
`.vidro` (pílulas de navegação), `.filtros` (barra de filtros) e
`.segmentado` (eixos do plano). A tira de estatísticas virou folha sólida,
o cabeçalho ao rolar virou fio de papel e a folha de seções é papel.

## A planilha

Três abas, cada uma fazendo o que só uma planilha sabe fazer:

| Aba | Para quê |
| --- | --- |
| `Provas` | as 11 provas com nota, os cinco atributos, preparo e comentário — o mesmo dado que o site lê |
| `Resumo` | médias por método com gráfico de barras nativo, recalculado sozinho |
| `Site` | o mapa das rotas, o que cada uma calcula, a origem do dado, e a paleta |

`Site` é documento, não duplicata: serve para bater o site contra a planilha
quando alguém quiser saber de onde vem a barra do ranking ou o quadrante do
plano. Cada linha diz a rota, o que ela mostra e de que parte do Postgres
sai — `vw_provas`, um `group by`, uma ordenação por data ou dois atributos
cruzados. As três últimas linhas são a prova de produção: `200 em 114 ms`
no preflight do build, escrita negada com a chave publicável (RLS), e as
nove rotas renderizadas.

## Licença

MIT
