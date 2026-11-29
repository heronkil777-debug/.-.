# Fornalha — site da pizzaria

Site do Marcão, feito em **Next.js 16 (App Router) + TypeScript** e publicado na
Vercel.

> **No ar:** https://fornalha-sandy.vercel.app
> Projeto `fornalha` (`prj_KsS8YyWzwMqbdIgoD0JUEhkQxwgL`) na Vercel.

## Rodar no seu computador

Precisa de Node 20 ou mais novo.

```
npm install
npm run dev      # http://localhost:3000
```

Outros comandos:

```
npm run build     # build de produção
npm run start     # serve o build
npm run typecheck # tsc --noEmit
```

## Páginas

| rota | arquivo | conteúdo |
| --- | --- | --- |
| `/` | `app/page.tsx` | capa com o forno, faixa de destaques, como a pizza é feita, trinca de fotos, bloco dos 8 anos |
| `/cardapio` | `app/cardapio/page.tsx` | tradicionais, especiais da casa, doces e bebidas, com preço e ingredientes |
| `/sobre` | `app/sobre/page.tsx` | a história dos 8 anos, o Marcão, a equipe, os princípios |
| `/locais` | `app/locais/page.tsx` | mapa, endereço, horário, retirada, delivery, estacionamento |
| `/contato` | `app/contato/page.tsx` | WhatsApp em destaque, telefone, como pedir em 3 passos |

Também existem `app/not-found.tsx` (404), `app/sitemap.ts` e `app/robots.ts`.

## Onde ficam os dados

**Tudo que é do negócio está em `lib/dados.ts`**: WhatsApp, endereço, horários,
serviço, e-mail, assinatura, cardápio completo e preços. Mudar um preço ou o
número do zap é mexer num arquivo só — todas as páginas puxam de lá.

A categoria do cardápio vive na URL (`/cardapio?categoria=doces`), resolvida no
servidor. Dá para mandar o link direto no WhatsApp e abrir já filtrado.

## Decisões que seguem o pedido do cliente

- **Paleta**: carvão `#1a1613`, brasa `#d9481f`, farinha `#f2e8d5`. Nenhum
  verde/vermelho/branco de bandeira.
- **Fonte manuscrita só onde é "feito à mão"**: nome da casa, nome dos pratos e
  a citação do Marcão. Todo o resto em Inter, pensado primeiro para o celular.
- **Sem formulário**: contato é WhatsApp, com botão fixo no canto em todas as
  páginas.
- **Sem pop-up, sem newsletter, sem rastreador.**

## Fontes e imagens

As fontes são servidas pelo próprio projeto (`next/font/local` lendo
`public/fonts/`): Inter 400/500/700/800 e Caveat 400/700. Nada de Google Fonts —
carrega mais rápido e não depende de terceiro.

As imagens passam por `next/image`: o navegador recebe o tamanho certo para a
tela, em WebP, em vez do jpg de 1,5 MB.

As cinco fotos em `public/images/` foram geradas por IA como referência de clima
(forno, massa, fatia, salão, equipe). **Não são da pizzaria do Marcão.** Trocar
pelas fotos reais mantendo os mesmos nomes de arquivo — fotos reais do forno dele
vendem muito mais do que qualquer imagem gerada.

## Dados fictícios — conferir com o Marcão antes de divulgar

O site está completo e no ar, mas os dados de contato e os preços são
**fictícios**, escolhidos para ficar coerentes com o bairro que ele descreveu.
Trocar pelos reais em `lib/dados.ts`:

| onde | valor no site | trocar por |
| --- | --- | --- |
| WhatsApp (5 páginas + botão flutuante) | `(18) 98877-1234` → `wa.me/5518988771234` | número real |
| Endereço | Rua Coronel Albino, 312 — Vila Formosa, Presidente Prudente/SP | endereço real |
| Horário | ter–qui 18h–23h · sex/sáb 18h–23h30 · dom 18h–22h30 · seg fechado | horário real |
| Preços | tradicionais R$ 34–52 · especiais R$ 50–59 · doces R$ 33–34 · bebidas R$ 6–16 | tabela do Marcão |
| Delivery | só no bairro, taxa R$ 6, 40–50 min | confirmar se existe e a taxa |
| E-mail | contato@fornalha.com.br | e-mail real ou remover |
| Mapa | bloco estilizado com botão para Google Maps/OpenStreetMap | embed do Google Meu Negócio, se tiver |
| Fotos | 5 imagens geradas por IA | fotos reais da pizzaria |

O JSON-LD em `app/layout.tsx` também repete horário e endereço para o Google
mostrar na busca — se mudar o endereço, ajuste lá também.

## SEO

`app/layout.tsx` traz título, descrição, Open Graph (o cartão que aparece quando
alguém manda o link no zap) e um JSON-LD `Restaurant` com horários, endereço e
telefone. `sitemap.xml` e `robots.txt` são gerados pelo próprio Next.

## Deploy

O projeto está ligado ao repositório GitHub `heronkil777-debug/.-.` na Vercel,
framework Next.js. **A criação automática de deploy está desligada no projeto**,
então um push não publica sozinho: o deploy é criado explicitamente apontando
para o commit (foi assim que o de produção saiu do `66df82b`).

Domínio próprio (`fornalha.com.br` ou o que o Marcão tiver) é configurado em
Vercel → projeto `fornalha` → Domains.

## Verificado

O site foi aberto em navegador de verdade (Chromium) em 1440×900 e 390×844:
sem erro de console, navegação funcionando, abas do cardápio filtrando e gravando
a categoria na URL, fontes carregando de `public/fonts` e imagens respondendo
200. Prints em `screenshots/`.

O deploy de produção passou com build limpo (9 páginas, incluindo as estáticas) e
as cinco rotas respondendo 200 no domínio público, com o filtro
`?categoria=doces` funcionando.
