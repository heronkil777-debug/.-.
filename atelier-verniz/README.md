# Atelier Verniz — site do Caio

Site do Atelier Verniz, estética automotiva de alto padrão. Duas páginas: a
principal (serviços com preço e prazo, antes e depois, agendamento) e uma curta
com o processo do carro.

O ponto do briefing: **quem tem carro desses quer saber o que vocês fazem,
quanto custa e quanto tempo o carro fica.** Então preço e prazo aparecem antes
de qualquer frase bonita, e não existe cadastro, pop-up nem "solicite seu
orçamento" para chegar até eles.

Next.js 16 (App Router) + TypeScript, publicado na Vercel.

---

## Atualizar

**Preços, prazos e textos de serviço ficam todos em `lib/estudio.ts`.**

```ts
{
  id: "ceramica",
  nome: "Proteção cerâmica",
  desde: 2400,              // em reais, inteiro
  dias: "3 dias úteis",
  horas: "16 a 20 horas de bancada",
  ...
}
```

Mexer no `desde` muda o card do serviço, o "serviço mais barato" da faixa de
fatos e a barra do celular — tudo junto, porque todos leem o mesmo número.

`processo` alimenta tanto o resumo da página principal quanto a página
`/processo`. Uma lista, dois lugares.

---

## Rodar no seu computador

```
npm install
npm run dev      # http://localhost:3400
```

```
npm run build
npm run start
npm run typecheck
```

---

## Como está dividido

**Página principal (`/`)**

| seção | o que faz |
| --- | --- |
| **Capa** | foto da porta com o galpão refletido; título com a promessa ("com preço") |
| **Faixa de fatos** | serviço mais barato, prazo, número de baias, anos de bancada |
| **Serviços** | três cards com preço inicial, prazo médio, o que está incluso e o par antes/depois |
| **Agendar** | modelo, ano, o que a pessoa quer, nome e telefone → WhatsApp com o pedido escrito |
| **Processo** | resumo das cinco etapas, com link para a página completa |
| **Fecho e rodapé** | contato, endereço, horário, estacionamento |

**Página de processo (`/processo`)**

As cinco etapas com hora: recebimento e laudo, lavagem técnica, bancada,
inspeção com luz, revisão com o cliente. Mais o resumo de prazo e preço de cada
serviço — tudo numa página curta.

---

## Decisões que seguem o pedido

- **Cores:** grafite `#1C1F24` de fundo, pérola `#E6E8EB` no texto e azul de
  ferro `#3E6A8A` **só** em botão e preço. Sem dourado em lugar nenhum.
- **Tipografia:** Archivo nos títulos e Space Mono nos números — preço e prazo
  são dados técnicos, então aparecem em fonte de dado, e não em serifa de luxo.
- **Capa em duas faixas:** a foto ocupa o topo sem texto por cima. A primeira
  versão tinha o título sobre a lataria, e o reflexo claro comia as letras;
  separar a foto do texto resolveu e deixou a imagem mais limpa.
- **Antes e depois sem truque:** os dois quadros usam a mesma luz e o mesmo
  enquadramento, com a legenda "mesma luz" e "sem filtro" impressa embaixo.
- **Nada de pop-up, vídeo automático ou contador de vagas.** O único elemento
  fixo é a barra do celular, com o preço inicial e o botão de agendar.
- **Abre rápido:** imagens em ~1400 px e 72–80% de qualidade, fontes locais,
  nenhum script de terceiro.

---

## O que ainda depende do Caio

Telefone, endereço e horário estão como **placeholder** — ele não passou os
reais. O que é ilustrativo:

| campo | no site | o que fazer |
| --- | --- | --- |
| Telefone / WhatsApp | (18) 99654-3210 | trocar pelo número real |
| Endereço | Rua Chácara do Sol, 240 — Jardim Bela Vista | trocar pelo galpão real |
| Preços iniciais | R$ 1.200 / R$ 2.400 / R$ 900 | confirmar com ele |
| Prazos | 1–2 dias, 3 dias, 1–3 dias | confirmar com ele |
| Fotos de antes e depois | imagens geradas | trocar por fotos reais dos serviços dele |

O site está escrito na primeira pessoa ("respondo eu mesmo", "eu confiro com
você") porque o Caio trabalha sozinho nas duas baias.

---

## Verificado

Aberto em Chromium de verdade em 1440×950 e 390×844, nas duas páginas: zero erro
de console. O formulário foi testado escolhendo "Proteção cerâmica", modelo
Macan, ano 2022, texto livre, nome e telefone — o link sai

```
wa.me/5518996543210?text=Oi, Caio. Quero agendar no Atelier Verniz. …
Serviço: Proteção cerâmica / Carro: Macan 2022 / O que eu quero: …
```

Ajustes na verificação: o título da capa ficava sobre o reflexo claro do carro e
perdia contraste (capa virou duas faixas); o topo fixo deixava o texto passar por
trás durante a rolagem (fundo mais opaco); o rótulo de hora na página de processo
estava com o filete do "olho" (virou rótulo simples).

Prints em `screenshots/`.

---

## Publicar

Projeto na Vercel ligado a `heronkil777-debug/.-.`, diretório raiz
`atelier-verniz`.
