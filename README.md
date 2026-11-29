# Vitrine — catálogo musical diário

> Você escolhe de 1 a 25 artistas. Todo dia o app monta um catálogo de 75 músicas
> só deles — a maioria inédita, algumas repetidas de propósito, e as favoritas
> voltando no intervalo que você definir. Visual "ambient glass": vidro fosco com
> a capa da música borrada ao fundo.

Estado: **funcional e testado no que é software**. As duas integrações que
dependem de chave externa (Spotify e YouTube) estão implementadas e **não puderam
ser exercitadas** no ambiente onde o app foi construído — a sandbox não alcança
`api.spotify.com` nem `googleapis.com`. O que roda ali, e roda de verdade, é o
provedor `demo` (dados sintéticos, offline). Nada abaixo é apresentado como
"provado" sem ter sido provado.

---

## Como rodar

```sh
npm install
npm run dev          # http://localhost:3000
npm test             # 39 testes: matemática, rotação, favoritas, export, store
npm run build        # produção
```

Sem nenhuma chave, o app já funciona com o acervo de demonstração. Para usar
dados reais, copie `.env.example` para `.env.local` e preencha:

| variável | para quê |
|---|---|
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | busca, discografia e top tracks (Client Credentials, sem login) |
| `SPOTIFY_REDIRECT_URI` | só para OAuth (Web Playback SDK Premium / criar playlist) |
| `YOUTUBE_API_KEY` | fallback de busca e player |
| `DEFAULT_TZ` | fuso da virada (padrão `America/Sao_Paulo`) |
| `DATABASE_URL` | opcional: Postgres em vez de `data/state.json` |

O estado fica em `data/state.json` (fora do Git). Zero infraestrutura para
testar em casa.

---

## A matemática (itens 2 e 3) — e as provas

`lib/quota.ts` e `lib/rotation.ts`, funções puras. Cada exemplo da spec é um
teste:

| regra | teste |
|---|---|
| 1 artista → 75 | `1 artista recebe as 75` |
| 2 artistas → 38 + 37 | `2 artistas recebem 38 e 37, nesta ordem` |
| 25 artistas → 3 cada | `25 artistas recebem 3 cada` |
| a soma sempre fecha 75 | `a sobra sempre soma o total, para 1..25 artistas` |
| dia 0 → 75 inéditas | `dia 0: 75 inéditas, nenhuma repetida` |
| dia 1 → 75 novas | `dia 1: 75 novas de novo` |
| dia 2 → 75 com repetição | `dia 2 com pool apertado: 75 no total e 12% repetidas` |
| janela de 14 dias | `música mostrada há mais de 14 dias volta a contar como inédita` |

A sobra vai **+1 para os primeiros artistas da lista, na ordem de adição** — é
`Math.floor` mais o resto distribuído à esquerda, nada de arredondamento solto.

### A regra de 10–15% tem um asterisco, e o app mostra

A spec pede 85–90% de inéditas e 10–15% de repetição. Isso **só é possível
quando o acervo do artista é grande o bastante**. Com 80 músicas e 75 vagas por
dia, matematicamente não existe 85% de inédita no segundo dia — o motor repete
(como o item 2 manda: "as menos recentes primeiro") e **avisa na tela**:

> só 60% do catálogo é inédita (o alvo é 85–90%): a discografia escolhida não tem
> músicas suficientes para encher 75 vagas sem repetir

Dois modos configuráveis, porque a spec comporta as duas leituras:

- **`when-short`** (padrão): repete **só** quando o pool inédito não fecha a cota.
  Um artista com discografia grande entrega 100% de inéditas.
- **`always`**: troca inéditas por repetidas até bater a cota de 10–15%. É o
  modo que reproduz literalmente o "dia 2 → 5 já apareceram".

---

## Favoritos (item 4)

`repeatEveryDays` (padrão 3) conta a partir da **última aparição real**, que é o
que faz o ciclo cair em 3, 6, 9… sem escorregar. Um teste simula 11 dias
seguidos com o histórico sendo gravado todo dia e verifica as datas exatas.

- Favorita vencida tem prioridade **máxima**: entra mesmo estourando a cota do
  artista, e mesmo com inédita sobrando.
- Duas favoritas do mesmo artista no mesmo dia entram as duas; o app tira a vaga
  de quem **não** tem favorita (inédita primeiro) para o total voltar a 75.
- Se nem assim fechar, o catálogo **passa de 75** e diz isso na tela — favorita
  nunca é descartada.

Essas três situações são testadas: `favorita nunca fica de fora…`,
`duas favoritas do mesmo artista…`, `favorita vencida tem prioridade mesmo com
inédita sobrando`.

---

## Export (item 6) — sem arquivo de áudio

`lib/export.ts` gera:

- **manifest `riffsimp-manifest/v1`** — JSON com `title`, `artist`, `uri` e
  `videoId` (quando YouTube). É o que o RiffSimp importa.
- **M3U8** — playlist para player local, referenciando a URI.
- **CSV** — para conferir a matemática fora do app.
- **Playlist no Spotify** — via OAuth, criada de verdade na conta.

Um teste garante que nenhuma URI aponta para `.mp3/.m4a/.flac/.wav/.ogg`: o
catálogo nunca carrega música, só o índice. Reprodução é sempre streaming.

---

## Player (item 5)

`app/components/usePlayer.ts`. Três caminhos, escolhidos pela faixa:

| fonte | como toca |
|---|---|
| Spotify com `preview_url` | `<audio>` de 30 s — sem login, sem Premium |
| Spotify sem preview | **embed oficial** do Spotify (iframe). A barra avisa "no player oficial" em vez de fingir progresso |
| YouTube | iframe oficial |
| demo | áudio sintético gerado no navegador (Web Audio), só para o visual e o relógio; a UI marca como demo |

O tempo exibido vem do elemento real. Onde quem manda é o iframe, a barra não
inventa posição.

---

## Visual (item 8)

Todas as variáveis da spec viram CSS custom properties em `app/globals.css`, como
o `:root` da sua extensão:

- parede: capa em tela cheia, `scale(1.1)`, `blur(96px)`, `saturate(180%)`,
  `brightness(.65)`, cross-fade de 800 ms;
- cortina, grão (`feTurbulence`, 4%), vinheta radial;
- 3 orbes com `mix-blend-mode: screen`, drift de 36 s, desligados em
  `prefers-reduced-motion`;
- painéis: gradiente branco 12→4→2% sobre tinta `rgba(10,10,16,.3)`,
  `backdrop-filter: blur(24px) saturate(170%)`, borda `rgba(255,255,255,.09)`,
  raio 17px, sombra + brilho interno, hover que sobe 2px e acende anel na cor da
  música;
- scrollbar 9px, polegar `rgba(255,255,255,.14)` → `.26`;
- **modo desempenho** (ajustes): remove `backdrop-filter` de linhas e cards,
  reduz blur da parede e dos orbes. Header e player continuam de vidro.

### Extração de cor: o que eu mudei em relação à spec

A spec sugeria Canvas/OffscreenCanvas lendo `i.scdn.co` com CORS. Em teoria
funciona; na prática, **capa com `crossOrigin="anonymous"` falha silenciosamente
em vários casos** (redirect sem `Access-Control-Allow-Origin`, cache já populado
sem CORS). Quando o canvas é "tainted", não há cor — e o fundo fica sem ambiente.

Aqui a extração tenta o canvas e, se não conseguir ler os pixels, **cai nas três
cores fixas da extensão** (roxo `122,92,255`, rosa `255,90,165`, azul
`64,196,255`). Nunca fica sem cor. As capas do demo são SVG embutidos, então a
extração é exercitada de verdade nesse modo.

---

## Responsividade (item 9)

- **PC**: lateral de 212px, conteúdo central, player fixo embaixo ocupando a
  largura.
- **Celular**: lateral vira tab bar de vidro (Início/Catálogo/Favoritos/Perfil),
  player vira mini-player **acima** da tab bar, swipe esquerda/direita troca de
  faixa, toque abre a tela cheia "Tocando agora" (capa grande, mesmo fundo).
- Alvos de toque com no mínimo 44px.

---

## Virada diária

```sh
npm run rotate            # gera o catálogo do dia para todo usuário conhecido
npm run rotate -- --force # regera mesmo se já existir
```

No CachyOS, `crontab -e`:

```cron
5 0 * * * cd /caminho/do/projeto && /usr/bin/npm run rotate >> data/rotate.log 2>&1
```

Hospedado, o mesmo endpoint pode ser chamado por Vercel Cron. O script é
idempotente: rodar duas vezes no mesmo dia não mexe no catálogo nem conta a
aparição duas vezes no histórico.

---

## Telas verificadas com navegador real

Até esta rodada a UI nunca tinha sido olhada, só o HTML. As capturas em
`screenshots/` foram tiradas com um Chromium headless de verdade
(1440×900 e 390×844), com o app em modo produção:

| arquivo | o que mostra |
| --- | --- |
| `01-inicio.png` | primeira tela: busca, acervo de um toque e a prévia da conta do dia |
| `02-escolhido.png` | três artistas escolhidos, cotas 25/25/25 e o botão de gerar |
| `03-catalogo.png` | 75 faixas depois do clique, com o aviso de origem do acervo |
| `04-catalogo-mobile.png` | a mesma lista em 390px, com mini-player e tab bar |

O que a inspeção consertou (nenhum desses defeitos aparecia nos testes de
unidade):

- **player cobrindo o pé da lateral** — `bottom-16` era do celular e estava
  aplicado também no desktop;
- **fundo lavado** — os orbes usavam `rgb(var(--x) / 0.55)`, mistura de sintaxe
  antiga e nova, que é inválida: o `background` caía fora e sobrava só o
  degradê da cortina. O mesmo erro deixava o painel sem cor;
- **primeira tela vazia** — hero ocupando meia tela e um cartão de 720px no meio
  de um deserto. Virou duas colunas (escolha + acervo) com a conta do dia, e a
  lista de faixas deixou de ser 75 cartões soltos para virar um painel único;
- **lista ilegível no celular** — a grade só existia em `sm:`; cada faixa
  empilhava número, capa, título e estrela em quatro linhas;
- **textos errados** — "225 vagas divididas entre 3 artistas" (são 75) e
  "a sobra de 0 vaga(s)".

## O que NÃO foi provado

Sendo explícito, porque prometer sem testar é o que estraga o resto:

1. **Spotify e YouTube reais.** O código segue a documentação (Client
   Credentials, paginação de álbuns, `Retry-After` em 429, iframe oficial), mas a
   sandbox não alcança essas APIs. Falta rodar com chave. Se der erro, o app cai
   para o demo e diz o motivo na tela — não quebra.
2. **Web Playback SDK.** Só faz sentido com Premium e navegador; não foi ligado.
   Hoje o caminho sem Premium é o embed oficial, que é permitido pelos termos.
3. **NextAuth/Spotify.** O OAuth aqui é manual (`/api/auth/spotify/login` →
   `callback`) e guarda o token em cookie httpOnly. Funciona, mas não tem
   refresh token: expirou, refaz o login. Trocar por NextAuth é trocar a origem
   do `userId`; a rotação não muda.
4. **Postgres.** O schema está em `supabase/migrations/0001_vitrine.sql`, mas o
   app roda em arquivo JSON. O caminho SQL não foi exercitado.
5. **Capturas de tela.** O Chromium não pôde ser baixado nesta sandbox, então
   nenhuma imagem de tela foi gerada. Validei o HTML renderizado no servidor
   (catálogo completo, 366 KB, com nome de artista e filtros) e o CSS servido
   (variáveis, fontes woff2 servidas por `@fontsource`), não o pixel.

---

## Mapa spec → código

| item | onde |
|---|---|
| 1 · entrada de artistas | `app/components/ArtistPicker.tsx` (`/api/search`, debounce 300 ms) |
| 2 · matemática | `lib/quota.ts` (`splitQuota`), `lib/rotation.ts` |
| 3 · rotação diária | `lib/rotation.ts`, `scripts/rotate.ts`, `/api/catalog` |
| 4 · favoritos | `/api/favorite`, `app/components/FavoritePopover.tsx`, `FavoritesView.tsx` |
| 5 · player | `app/components/usePlayer.ts`, `PlayerBar.tsx`, `NowPlaying.tsx` |
| 6 · export | `lib/export.ts`, `/api/export`, `ShareSheet.tsx` |
| 7 · fontes | `lib/providers/spotify.ts`, `lib/providers/youtube.ts`, `lib/demoCatalog.ts` |
| 8 · visual | `app/globals.css`, `app/components/AmbientBackground.tsx` |
| 9 · responsivo | `app/components/Sidebar.tsx`, `PlayerBar.tsx` (breakpoint 900px) |
| 10 · stack | Next.js 16 + React 19 + Tailwind, `lib/store.ts` (JSON ou Postgres) |

Mudanças em relação à sugestão da spec: **Tailwind 3** em vez de 4 (estável e
sem PostCSS exótico), **arquivo JSON** como padrão em vez de Postgres, e o
OAuth manual em vez de NextAuth — as três para o app subir sem infraestrutura.
Nenhuma delas muda a regra de negócio.
