# Balcão 6 — site do Tomo

Site do Balcão 6, sushi bar de seis lugares. **Uma página**, feita para abrir
rápido no celular de quem está no metrô: nenhum cadastro, nenhum pop-up,
nenhuma biblioteca de animação.

Next.js 16 (App Router) + TypeScript, publicado na Vercel.
Toggle de imagem único (a capa) e mais nada de foto grande.

---

## Atualizar antes do serviço

**Tudo que muda de um dia para o outro está em `lib/balcao.ts`.**

```ts
export const dataDeHoje = "quinta, 5 de dezembro";
export const lugaresLivres: number = 2;   // quantos dos 6 ainda têm
```

- **`lugaresLivres`**: com 1 ou 2, o site já avisa em vermelho ("último lugar").
  Com `0`, a reserva vira "balcão cheio" e oferece aviso por WhatsApp.
- **`dataDeHoje`** é escrita à mão de propósito: o menu é o de hoje, decidido na
  peixaria de manhã, não a data do servidor.

### O menu do dia

Cada peça em `menu` tem `nome`, `origem`, `preco`, `sobraram` e `nota`:

```ts
{ nome: "Robalo", origem: "litoral norte de SP", preco: 18, sobraram: 9,
  nota: "Fatia fina, com sal e um toque de limão. O peixe do dia." }
```

- `sobraram: 0` risca a peça e escreve **ACABOU HOJE** em vermelho.
- `sobraram` de 1 a 3 já fica em vermelho, avisando que está no fim.
- `peixes.doDia` é a linha que diz o que chegou — troque todo dia.

---

## Rodar no seu computador

```
npm install
npm run dev      # http://localhost:3200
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
| 1 | **Hoje no balcão** | quantos lugares livres, bolinhas dos seis, e o botão de reserva |
| 2 | **Menu do dia** | cada peça com origem, preço e quantas sobraram |
| 3 | **O que eu não faço** | a lista do Tomo: cream cheese, roll de quinze molhos, rodízio... |
| 4 | **Reserva** | quantas pessoas + horário, e o WhatsApp abre com a reserva escrita |
| 5 | **Contato e endereço** | no rodapé: telefone, WhatsApp, endereço e horário |
| 6 | **Sobre o balcão** | uma frase sobre cozinha e peixe — sem história de tradição |

---

## Decisões que seguem o pedido

- **Cores:** hinoki `#E9D8BE` no fundo, sumi `#1E1B18` no texto, e o
  vermelho-seco `#B5482E` **só** nos botões e no que está acabando.
- **Nada de japonês decorativo:** sem fonte de pincel, sem bambu, sem lanterna,
  sem letra japonesa. A tipografia é uma serifa de jornal (Instrument Serif) nos
  títulos e Inter no texto — legível no metrô.
- **Reserva sem cadastro:** nenhum campo de nome, e-mail ou telefone. A reserva
  é uma mensagem de WhatsApp já escrita.
- **Sem carrinho e sem delivery** — está escrito na lista do que ele não faz.
- **Uma foto só** (a capa). O resto é tipografia e espaço.

---

## O que ainda depende do Tomo

Os dados de contato **são os reais que ele passou** — telefone, WhatsApp,
endereço e horário já estão certos. O que é ilustrativo:

| campo | no site | o que fazer |
| --- | --- | --- |
| Peixes, origens e preços | robalo, atum, camarão, polvo, negi-toro... | trocar pelo menu real de cada dia |
| Sobras de cada peça | 9, 6, 0, 3... | atualizar conforme o balcão |
| Lugares livres | 2 de 6 | atualizar antes de abrir |
| Foto da capa | imagem gerada por IA | trocar por foto real das mãos dele cortando |
| `funciona aos feriados` | não tratado | confirmar se abre em feriado |

A data do site (`dataDeHoje`) também é fixa até alguém trocar — se quiser que
ela venha do relógio automaticamente, é uma mudança pequena, mas aí o menu passa
a "mudar sozinho" sem o peixe mudar, então deixei escrita à mão.

---

## Verificado

Aberto em Chromium de verdade em 1440×950 e 390×844: zero erro de console,
reserva testada clicando em "2 pessoas" e "20:30" — o link sai
`wa.me/...text=Queria reservar 2 lugares no balcão às 20:30, quinta, 5 de
dezembro`. A peça esgotada (camarão) aparece riscada com "acabou hoje" em
vermelho. Prints em `screenshots/`.

Ajustes durante a verificação: o texto da capa estava colado na borda no
celular (padding lateral), o "de" automático na origem criava "de litoral norte
de SP" (virou um marcador neutro), e o aviso de lugares ocupados foi movido para
ficar legível acima do cartão de reserva.

---

## Publicar

Projeto na Vercel ligado a `heronkil777-debug/.-.`, diretório raiz `balcao-6`.
