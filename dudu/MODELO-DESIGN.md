# Como foi feito o site do Hambúrguer do Du — o modelo

Registro do projeto **⭐ FAVORITO** (aprovado pelo Heron e pago pelo cliente em
01/12/2026). Serve de molde para o próximo site de negócio local que precisa
**vender**, não só aparecer.

Produção: https://hamburguer-do-du.vercel.app
Painel do dono: `/painel` (PIN no banco, nunca escrito na tela)

---

## 1. A decisão que definiu tudo

O cliente não pediu "um site bonito". Ele pediu quatro coisas que o site tinha que
**fazer**: pedido no zap montado, fidelidade sem conta, promoção que ele trocaria
sozinho, e abrir rápido no celular.

Isso muda o projeto de "página" para "ferramenta". A regra que saiu daí:

> **Se o dono precisa te chamar para trocar preço, data ou promoção, o site está
> incompleto.** O painel faz parte do produto, não é extra.

---

## 2. O desenho (design)

### Paleta

| Token | Hex | Onde usa |
| --- | --- | --- |
| `--brasa` | `#d6321f` | botão principal, selo cheio, faixa da promoção |
| `--brasa-clara` | `#f0532f` | preço em destaque, hover, chama da vela |
| `--brasa-fundo` | `#8f1d10` | base do gradiente da faixa vermelha |
| `--chapa` | `#0f0505` | fundo da página (preto **quente**, nunca `#000`) |
| `--carvao` | `#1c1313` | cartões |
| `--carvao-alto` | `#261a19` | topo dos cartões (dá volume) |
| `--creme` | `#f7ecdc` | texto principal (creme, não branco puro) |
| `--creme-suave` / `--creme-fraco` | rgba do creme | texto secundário |

**Por que preto quente e creme em vez de preto e branco:** o briefing pedia
"rústico mas moderno, de bairro, sem parecer pizzaria chique". Preto puro + branco
puro é vitrine de luxo. Preto com vermelho dentro e texto creme parece mesa de
madeira sob luz quente. É a diferença entre showroom e churrasqueira.

**O vermelho só aparece em três lugares:** botão, preço e faixa da promoção. Se o
vermelho estivesse em tudo, nada seria destaque. Regra: a cor da marca é escassa.

### Grade e ritmo

- Coluna única de leitura, `max-width: 1080px`, com `--folga: clamp(1.05rem, 4.4vw, 2.2rem)`
- Seções separadas por **filete de 1px** (`--linha`), não por sombra ou caixa
- Cada seção abre com um "olho": quadradinho vermelho + rótulo em caixa alta
  espaçada, seguido de título grande. Isso cria ritmo de leitura sem precisar de
  espaçamento exagerado

### Tipografia (a escolha mais importante do visual)

| Papel | Fonte | Por quê |
| --- | --- | --- |
| Título | **Alfa Slab One** | slab serif de tabuleta de bar. Dá o "rústico" sem virar "antigo" — é pesada e limpa, não decorada |
| Rótulo/botão | **Barlow Condensed 600/700** | condensada, caixa alta, espaçamento `0.09em` em botão. Texto longo cabe em botão estreito e continua legível |
| Corpo | **Rubik 400/500/700** | geométrica e neutra. Contrapeso moderno ao slab, é o que impede o site de parecer retrô |

As três são **locais** (`next/font/local`, 6 arquivos woff2, ~120 KB no total).
Nunca Google Fonts: mais lento e quebra quando o CSS delas não carrega.

### Texturas sem peso

Madeira e brasa são **gradiente CSS**, não imagem:

```css
/* grão de madeira queimada, 0 KB de download */
body::before {
  background-image:
    repeating-linear-gradient(92deg, rgba(255,255,255,.014) 0 1px, transparent 1px 5px),
    repeating-linear-gradient(2deg, rgba(0,0,0,.22) 0 2px, transparent 2px 9px);
}

/* a faixa da promoção tem trama diagonal, igual lona de barraca */
background-image: repeating-linear-gradient(117deg, rgba(0,0,0,.18) 0 2px, transparent 2px 7px);
```

### A capa

Foto ocupando a tela toda com **gradiente de baixo pra cima** (`--chapa` até 34% da
altura), o texto por cima. Lição aprendida no Atelier Verniz: texto sobre foto clara
não lê bem nem com véu forte. Aqui funcionou porque a foto é escura na base e o
gradiente termina no fundo da página — o texto pousa no escuro, não na imagem.

### A brasa

`BrasaEntrada.tsx`: 57 linhas, **zero imagem e zero biblioteca**. Dois círculos
concêntricos (`::before` núcleo, `::after` halo) com gradiente radial e 7 faíscas
animadas com `--dx/--dy` inline.

Regras que fazem ela não atrapalhar:
- 1,4 s no total, e `display: none` depois
- sai na hora no primeiro `pointerdown` ou `scroll`
- `sessionStorage` → aparece **uma vez por sessão**, não a cada página
- `prefers-reduced-motion: reduce` **desliga completamente**

---

## 3. A arquitetura

```
dudu/
  app/
    page.tsx            server component: busca dados, monta as seções
    globals.css         tokens + todos os componentes (1 arquivo, ~1950 linhas)
    layout.tsx          fontes locais, metadata, JSON-LD Restaurant
    painel/page.tsx     client: painel do dono com PIN
    components/
      Cardapio.tsx      carrinho + pedido (488 linhas)
      Fidelidade.tsx    cartela + consulta por telefone
      BrasaEntrada.tsx  a animação
  lib/
    loja.ts     dados do negócio (endereço, horário, taxa, regra de fidelidade)
    banco.ts    chamadas ao Supabase (chave publicável, só RPC)
    reserva.ts  cardápio + promoção + combo de emergência
    festa.ts    cálculo de dias até a data e qual fase vale hoje
```

**Três arquivos separados por um motivo:** `loja.ts` é o que você edita quando o
cliente manda o telefone certo. `banco.ts` é o que lê/escreve. `reserva.ts` é o que
segura o site de pé quando o banco cai. Se misturar, qualquer mudança vira risco.

### A regra de ouro do banco

O navegador usa **só a chave publicável**. Nenhuma tabela aceita escrita anônima.
Toda escrita passa por função `security definer` no Postgres:

- as do painel exigem PIN (hash `md5` em `config`)
- `criar_pedido` valida os dados e **calcula os selos no banco** — o cliente não
  consegue inventar selo nem preço mandando um JSON diferente pelo console

Isso é o que permite o site ser estático no front e ainda ter regra de negócio
confiável. Sem esse desenho, qualquer pessoa abriria o console e se daria 10 selos.

### A home que não cai junto

```ts
// ERRADO — se uma consulta falha, tudo some:
const [i, p, f] = await Promise.all([cardapio(), promos(), festa()]);

// CERTO — cada uma cai sozinha:
const cardapio = await banco.cardapio().catch(() => null);
if (cardapio?.length) itens = cardapio;
```

Esse bug existiu de verdade na v1.0 e descobri porque o combo não aparecia. Ficou
corrigido na v1.1. **Nunca `Promise.all` em seções independentes de uma landing.**

### Fallback em camadas (o cliente tem internet de chuva)

1. **Banco responde** → mostra o real
2. **Banco cai** → `reserva.ts` mostra cardápio, promoção e combo
3. **Pedido não registra** → abre o WhatsApp com o pedido já escrito e avisa que o
   selo não somou. **O botão nunca morre.**
4. **Mapa não carrega** → o bloco mostra endereço escrito + botão pro Google Maps

---

## 4. Receita para o próximo site de negócio local

1. **Liste os verbos do cliente, não as seções.** "pedir", "trocar a promoção",
   "contar o selo". Cada verbo vira função, e função que o dono não consegue usar
   sozinho é função que você vai fazer de graça pra sempre.
2. **Escolha 3 fontes por papel** (título, rótulo, corpo) e baixe local. A escolha
   do título define o clima: slab = bar, serif alta = restaurante, geométrica =
   moderno. Não misture dois títulos.
3. **Fundo quente, nunca `#000`.** Texto creme, nunca `#fff`.
4. **Cor de marca escassa.** Uma cor em três lugares vale mais que três cores.
5. **Faça o painel antes de embelezar.** É o que o cliente paga e o que evita
   chamado no seu zap toda semana.
6. **Teste em 390×844, sempre.** Se o carrinho não funciona com o polegar, o site
   não funciona.
7. **Prove que grava.** Pedido de teste real contra produção, e apague os dados
   depois. "Deve funcionar" não é entrega.
8. **Nunca imprima credencial na tela**, nem a senha inicial. (Errei nisso na
   v1.0: a senha estava escrita na página pública de login.)

---

## 5. Números do projeto

| | |
| --- | --- |
| Código | ~3.800 linhas em 13 arquivos |
| `globals.css` | ~1.950 linhas (todos os componentes num arquivo, por escolha) |
| Fontes | 6 woff2, ~120 KB, locais |
| Imagens | 2,8 MB (8 lanches + capa) |
| Bibliotecas de UI | **nenhuma** |
| Bibliotecas de animação | **nenhuma** |
| Dependências de produção | `next`, `react`, `react-dom` |
| Banco | Supabase Postgres, 5 tabelas, 12 funções RPC |

---

## 6. O que eu faria diferente

- **Pedir preço antes de gerar foto.** Foto de lanche muda se o preço muda na
  vitrine.
- **Rota de diagnóstico desde o primeiro deploy.** A sandbox não alcança o Supabase
  nem a Vercel; descobri isso tarde e perdi tempo olhando print sem cardápio.
- **Nunca deixar senha na tela de login**, nem como "senha inicial". Óbvio em
  retrospecto, e ficou no ar por algumas horas.
- **Fidelidade pensando no canal real.** Fiz "selo só pelo site" e o cliente me
  corrigiu: 90% dos pedidos dele chegam no zap. A pergunta certa seria "por onde o
  seu cliente pede hoje?" antes de desenhar a regra.
