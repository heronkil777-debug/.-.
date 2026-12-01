# Hambúrguer do Du — site

Hamburgueria de bairro, dois anos de chapa, Jardim Vale Verde. O site existe para
vender direto e tirar peso do iFood: cardápio com foto, pedido que cai no WhatsApp
montado e promoção que o próprio Du troca.

**Produção:** https://hamburguer-do-du.vercel.app
**Painel do Du:** https://hamburguer-do-du.vercel.app/painel

## Como rodar

```bash
npm install
npm run dev     # http://localhost:3500
npm run build && npm start
```

## O que o Du troca sozinho

No `/painel`, com a senha (padrão `duchapa10`, trocada em **Ajustes**):

| Aba | O que faz |
| --- | --- |
| Pedidos | vê os pedidos, marca na chapa / saiu / entregue, chama o cliente no zap |
| Promoção | um cartão por dia da semana, com preço cheio e preço da promo |
| Fidelidade | quem está com quantos selos e quantos brindes já levou |
| Ajustes | troca a senha do painel |

A senha **não aparece escrita na tela de login** (de propósito: a página é pública).
Se o Du esquecer, troca-se direto no banco pela função `trocar_pin`.

A promoção é **por dia da semana**: o site mostra sozinho a de hoje. Ele não precisa
lembrar de trocar nada de manhã. O robô de verdade é o banco.

## Onde ficam as coisas

- `lib/loja.ts` — endereço, telefone, horários, taxa de entrega, regra da fidelidade.
  **É o primeiro arquivo a mexer** quando o Du mandar o número certo.
- `lib/banco.ts` — leitura do cardápio/promo e as chamadas de escrita.
- `lib/reserva.ts` — cardápio e promoção de emergência, usados se o banco não responder.
- `app/components/Cardapio.tsx` — carrinho, taxa, montagem do pedido e mensagem do zap.
- `app/components/Fidelidade.tsx` — cartela e consulta por telefone.
- `app/painel/page.tsx` — o painel.
- `app/components/BrasaEntrada.tsx` — a brasa acendendo (CSS puro, 1,4 s).

## Banco (Supabase)

Projeto `xefgngdhjciuzfzqeomz`. Tabelas: `cardapio`, `promo`, `fidelidade`,
`pedidos`, `config` (guarda o hash do PIN).

Segurança: o navegador usa **só a chave publicável**. Nenhuma tabela aceita escrita
anônima. Toda escrita passa por função `security definer`: as do painel exigem o PIN,
e `criar_pedido` valida os dados e calcula os selos no próprio banco — o cliente não
consegue inventar selo nem preço.

## O que foi verificado

- build limpo (`npm run build`, 6 rotas) e TypeScript sem erro
- pedido de ponta a ponta em produção: 2x Du Simples + 1x Smash Du + entrega =
  R$ 76,00, mensagem do WhatsApp com os itens e o total certos
- fidelidade: 10 lanches disparam o brinde automaticamente (testado no banco)
- CORS do Supabase liberado para o domínio do site (`200 · *`)
- sem erro de console em 1440×950 e 390×844
- `prefers-reduced-motion` desliga a brasa da entrada

## Pendências para o Du

1. **Trocar os contatos e o endereço** em `lib/loja.ts` (hoje são ilustrativos).
2. **Confirmar os preços** do cardápio — os que estão no site são ponto de partida.
3. **Fotos**: os 8 lanches já têm foto. Faltam porções e bebidas (mostram "foto em
   breve") e as fotos reais dos lanches dele devem substituir as geradas.
4. Trocar a senha do painel no primeiro acesso.

## Fidelidade com pedido no zap

O selo entra sozinho só no pedido feito pelo site. Quem pede direto no WhatsApp
não estava contando — o que deixaria de fora a maioria dos clientes hoje.
Por isso o painel tem **Somar selo**: o Du digita o WhatsApp, quantos lanches e
soma. Também tem **Entregar o brinde**, que zera a cartela e conta o resgate.

## Combo de aniversário

Tabela `festa`, com uma linha por fase. Cada fase tem uma faixa de dias
(`de_dias` / `ate_dias`) contada até 10 de dezembro. O site calcula os dias no
fuso de São Paulo e mostra só a fase que vale hoje, com contagem regressiva.
Quando o dia 10 passa, a contagem passa a apontar pro ano seguinte.
Editar as fases: `/painel` → (as fases já vêm prontas no banco).
