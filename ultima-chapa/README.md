# Última Chapa — o bilhete da noite

Site do Léo (Última Chapa). Não é um site de hamburgueria com cinco páginas:
é **uma página só**, feita para ser consultada com uma mão no celular e
atualizada antes do expediente.

Next.js 16 (App Router) + TypeScript, publicado na Vercel.

---

## Atualizar antes do expediente (é só isso)

**Tudo que muda de uma noite para outra está em `lib/noite.ts`.** Não precisa
mexer em nenhum outro arquivo.

```ts
export const restam = 18;          // quantos ainda tem
export const dataDaNoite = "quinta, 4 de dezembro";
export const abreAs = "19h";
```

- **`restam`** é a única coisa que liga e desliga o verde. Com número acima de
  zero, o site diz "tem hoje" e libera o pedido. Com `0`, a seção de pedido vira
  sozinha a comanda carimbada **"encerrado por hoje"** e o botão do celular
  passa a oferecer "me avisa". Abaixo de 12 o site avisa que está no fim.
- **`dataDaNoite`** é escrita à mão de propósito: o bilhete diz a noite que você
  escreveu, não a data do servidor.
- **`abreAs`** aparece na capa, na comanda, no rodapé e na barra do celular.

O burger da noite, a montagem (as sete camadas e as observações de cada uma),
os ingredientes com foto e os horários de retirada também estão nesse arquivo.

### Trocar o burger da noite

```ts
export const burger = {
  nome: "Dupla Chapa",
  preco: 42,
  resumo: "Dois discos finos de 70 g, esmagados na chapa quente...",
};
```

### Trocar o que você fala sobre cada camada

`camadas` é uma lista, na ordem do sanduíche (pão de cima primeiro). Cada item
tem `nome` e `nota`. A `nota` é o texto que abre quando a pessoa toca.

---

## Rodar no seu computador

```
npm install
npm run dev      # http://localhost:3100
```

```
npm run build     # build de produção
npm run start     # serve o build
npm run typecheck
```

---

## Como o site está montado

Uma página, três partes, nessa ordem:

| parte | o que faz |
| --- | --- |
| **A comanda de hoje** | papel creme preso com fita crepe, com o nome do burger, o que vai nele, o preço e o horário que a chapa acende |
| **A montagem** | sete camadas de cima pra baixo; tocar em cada uma abre a sua observação |
| **Pedir antes de acabar** | escolhe quantos, escolhe o horário e o WhatsApp abre com o pedido escrito |

Fora das três partes: a capa, as fotos dos ingredientes da noite, o retrato do
Léo no meio do serviço (dentro da parte de pedido, não como "nossa história") e
o rodapé com endereço, dias e horário.

Arquivos:

```
lib/noite.ts              ← o que muda a cada noite
app/page.tsx              ← a página inteira
app/components/Montagem.tsx   ← camadas que abrem no toque
app/components/Pedido.tsx     ← contador, horários e link do zap
app/components/Sinal.tsx      ← o verde de disponibilidade
app/globals.css           ← paleta e todo o visual
```

---

## Decisões que seguem o que o Léo pediu

- **Cores:** preto de ferro `#20201E` no fundo, creme de papel `#F1E6D0` no
  texto e verde ácido `#C5D93A` **só** no sinal de disponibilidade e no botão de
  pedido. Nenhum neon, nenhuma bandeira americana, nenhum tijolinho falso.
- **Títulos com cara de anotação de cozinha** (Kalam), texto limpo para ler no
  celular (Barlow), e os números do passe em monoespaçada (IBM Plex Mono):
  preço, lote, horário.
- **Sem fingir urgência.** Quando acaba, o site diz que acabou e oferece aviso
  por WhatsApp. Não vira contagem regressiva falsa.
- **Sem cadastro, sem carrinho, sem app.** O pedido é uma mensagem de WhatsApp
  já escrita.
- **Só retirada no balcão.** Não existe entrega, taxa ou integração de
  delivery — e o site diz isso.
- **Textura de papel e grão de filme** em CSS, sem imagem pesada.

---

## Dados fictícios — trocar pelos reais do Léo

O site está pronto, mas estas informações foram escritas para ficar coerentes
com o que ele contou. Trocar em `lib/noite.ts` (bloco `lugar`) antes de divulgar:

| campo | valor no site | trocar por |
| --- | --- | --- |
| WhatsApp | `(18) 99123-4567` → `wa.me/5518991234567` | número real |
| Endereço | Rua Barão do Rio Branco, 815 — Centro, Presidente Prudente/SP | endereço real |
| Instagram | `@ultimachapa` | o @ real |
| Preço | R$ 42 o burger | preço da noite |
| Lote | 60 por noite (restam 18) | o lote real |
| Dias | quinta a domingo | confirmar |
| Horário | 19h até acabar o lote | confirmar |

O JSON-LD em `app/layout.tsx` repete endereço e horário para o Google — se mudar
o endereço lá em `lugar`, ajuste o `openingHoursSpecification` também.

---

## Imagens

As seis fotos em `public/images/` foram geradas por IA como referência de clima:
capa (passe com burger e comanda), molho, cheddar, cebola, picles e o retrato do
Léo. **Não são fotos reais dele.** Trocar pelas reais mantendo os mesmos nomes
de arquivo — foto real de chapa suja vende muito mais que qualquer imagem gerada.

---

## Publicar

Projeto na Vercel ligado ao repositório `heronkil777-debug/.-.`, diretório raiz
`ultima-chapa`, framework Next.js.

O deploy é criado explicitamente apontando para o commit (o projeto está com a
criação automática desligada).

---

## Verificado

Aberto em Chromium de verdade em 1440×950 e 390×844: sem erro de console,
navegação por âncoras funcionando, camadas abrindo no toque e o botão de pedido
gerando o link `wa.me` com a mensagem certa ("Quero 2 Dupla Chapa pra retirar às
22:15"). O estado de lote esgotado foi testado de verdade, com `restam = 0`, e o
carimbo "encerrado por hoje" aparece no lugar do pedido. Prints em `screenshots/`.

Pontos ajustados durante a verificação: na capa, o burger ficava escondido atrás
do texto (foi gerada uma foto horizontal pensada para a capa, e no celular a foto
passou a ficar em cima do texto); a grade de ingredientes desalinhada no desktop;
o carimbo encostando nos horários; e o botão desabilitado parecendo ativo.
