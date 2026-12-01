# Brasa Crua — site do Dedé

Site da Brasa Crua, churrascaria de quintal em Presidente Prudente. **Uma
página**, feita para ser usada com uma mão só, em pé, na fila do açougue:
sem pop-up, sem contador de "últimas unidades", sem cadastro para ver o
cardápio, nenhuma biblioteca de animação.

Next.js 16 (App Router) + TypeScript, publicado na Vercel.

---

## Atualizar antes de abrir a brasa

**Tudo que muda de um dia para o outro está em `lib/brasa.ts`.**

```ts
export const brasa = {
  atualizado: "13h05",     // hora em que você olhou a grelha
  dia: "sexta",
  acabou: false,           // true = o site inteiro abre com "acabou a carne"
  proximaLeva: "17h30",    // hora da próxima leva, se acabou
};
```

### O que está na grelha

`levas` é a lista do que está no fogo, **na ordem em que sai**:

```ts
{ corte: "Picanha", peso: "350, 450 ou 600 g", sai: "13:20",
  desde: "12:30", ponto: "ao ponto, miolo rosado", estado: "no-fogo" }
```

- `estado: "saindo"` acende a linha em areia e escreve **SAINDO AGORA**.
- `estado: "acabou"` risca o nome e troca a hora por **ACABOU**.
- `acabaram` é a lista do que já saiu hoje e a que horas volta.

### Cortes, pesos e preços

Cada corte tem `porKg` (em centavos, para o "R$ / kg") e uma lista de `opcoes`
com `rotulo`, `gramas` e `centavos`. O preço de cada peso está escrito à mão,
sem arredondamento — se mudar o quilo, mude os três pesos junto.

**Tudo em centavos, sempre inteiro.** Nada de float com preço.

### O estado "acabou a carne"

Com `acabou: true`, o site:

1. abre com a faixa areia no topo: **ACABOU A CARNE — A PRÓXIMA LEVA SAI ÀS 17H30**;
2. troca a barra do celular para "acabou a carne · próxima leva" + botão "me avisa" (WhatsApp);
3. fecha o formulário de pedido antecipado com a explicação.

É só essa linha para virar o dia. Voltar para `false` reabre tudo.

---

## Rodar no seu computador

```
npm install
npm run dev      # http://localhost:3300
```

```
npm run build
npm run start
npm run typecheck
```

---

## Como a página está dividida

| # | seção | o que faz |
| --- | --- | --- |
| — | **Hoje na brasa** | o que está no fogo agora, hora prevista de cada corte, o que já acabou e a que horas volta |
| 1 | **Cortes** | picanha (350/450/600 g), fraldinha (400 g), costela (1 kg), linguiça (120 g) — com tempo de brasa, ponto, acompanhamento e preço por peso |
| 2 | **Porções de quintal** | farofa de bacon, vinagrete sem pele, pão de alho de 24 h, arroz de forno — cada uma com peso e preço |
| 3 | **Pedido antecipado** | corte + peso + horário (mínimo 1 h de antecedência) + nome e telefone → abre o WhatsApp com o pedido escrito |
| 4 | **Regras da casa** | ponto não muda, reserva só vale paga, não sai carne crua, cancelamento até 2 h antes |
| 5 | **Onde estamos** | endereço, horário, telefone/WhatsApp, estacionamento e o aviso de que não tem delivery |

---

## Decisões que seguem o pedido

- **Cores:** carvão `#2B2B2B` no fundo, areia de tijolo `#C98B5E` só em destaque
  e título, branco de guardanapo `#F3EFE6` no texto. Zero vermelho, zero verde,
  zero dourado.
- **Tipografia:** Oswald nos títulos (peso de cartaz de açougue, tudo em caixa
  alta) e Inter no texto. As duas são servidas pelo próprio projeto
  (`next/font/local`), sem requisição ao Google.
- **Uma foto por assunto, sem galeria:** a capa é a grelha de 30 cm com a
  costela e a fumaça; depois só o quintal, a picanha e as porções.
- **O "acabou" vem antes de tudo:** se a carne acabar, a primeira coisa da
  página é a faixa dizendo isso e a hora da próxima leva — não é um aviso
  escondido no rodapé.
- **Pedido sem cadastro:** nenhum e-mail, nenhuma senha, nenhum "crie sua
  conta". Só nome e telefone, que viram uma mensagem de WhatsApp já escrita.
- **Peso leve:** imagens em 1400 px e ~72% de qualidade (136–195 KB cada),
  nenhuma fonte remota, nenhum script de terceiro, nenhum pop-up. A página
  abre no 3G.

---

## O que ainda depende do Dedé

O contato e o endereço **são os reais que ele passou**. O que é ilustrativo:

| campo | no site | o que fazer |
| --- | --- | --- |
| Horários das levas | 13:00, 13:20, 14:30, 15:30 | trocar todo dia antes de abrir |
| O que já acabou | picanha 12:55, fraldinha 12:40 | trocar conforme a brasa |
| Preços por quilo e por peso | R$ 129,90/kg na picanha… | confirmar com ele; os pesos batem com o cálculo, o quilo é estimativa |
| Fotos | imagens geradas | trocar pelas fotos reais da grelha e do quintal |
| `atualizado` | 13h05 | é a hora que aparece no topo da lista |

Uma coisa que vale confirmar com ele: o site abre com **"brasca acesa"** de
sexta a domingo. Se ele quiser que o site se feche sozinho nos outros dias,
é uma mudança pequena em `lib/brasa.ts`.

---

## Verificado

Aberto em Chromium de verdade em 1440×950 e 390×844: zero erro de console.
O pedido foi testado clicando em Costela bovina + 1 kg + 16:30 + nome + telefone
— o link sai
`wa.me/5518998765432?text=Oi, Dedé. Quero fazer pedido antecipado na Brasa Crua.…`
com corte, peso, preço, hora, nome e o aceite das regras na mensagem.

O estado `acabou: true` também foi testado: faixa no topo, barra do celular
trocada, formulário fechado.

Ajustes durante a verificação: o título "O QUE ESTÁ NO FOGO" lia-se "FOCO" na
tipografia condensada (virou "O QUE ESTÁ NA GRELHA"); a barra fixa do celular
cortava o texto (encurtado e com reticências); o rodapé de quatro colunas
deixava a última sozinha (virou 2×2 no celular).

Prints em `screenshots/`.

---

## Publicar

Projeto na Vercel ligado a `heronkil777-debug/.-.`, diretório raiz `brasa-crua`.
