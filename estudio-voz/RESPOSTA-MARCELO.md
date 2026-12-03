# Marcelo — Estúdio de Voz
## Resumo do que dá, do que não dá, e como eu dividiria

Resposta ao briefing de 03/12/2026. Escrito para você repassar ao Marcelo sem
tradução: ele pediu que fosse corrigido quando falasse "bobeira", então este
documento corrige três coisas e confirma o resto.

---

## 1. A coisa mais importante — e não é técnica

> "um deles fechou e eu PERDI todas as vozes que eu tinha configurado e os áudios.
> nunca mais"

Entendi o trauma, e ele é justo. Mas tem um detalhe que ninguém contou pro
Marcelo, e que muda tudo:

**Servidor grátis não permite site de negócio.** Os planos gratuitos de hospedagem
(Vercel, Netlify, Render e similares) proíbem uso comercial nos termos de serviço.
Não é "vai dar problema um dia" — é regra escrita, e eles desativam sem avisar.
Quando desativam, o site sai do ar **e ele perde o acesso exatamente igual ao que
aconteceu antes**.

Então "de graça" + "nunca mais perder nada" são incompatíveis. É uma escolha:

| Opção | Custo/mês | Risco |
| --- | --- | --- |
| Hospedagem grátis | R$ 0 | **Alto** — pode ser suspensa, e ele repete o trauma |
| Hospedagem barata | ~R$ 20–35 | Baixo — contrato dele, ninguém derruba por "uso comercial" |
| Banco de dados grátis (Supabase) | R$ 0 | **Médio** — projeto free pausa depois de ~1 semana sem acesso |

O banco grátis do Supabase **pausa sozinho** por inatividade. Se ele viajar uma
semana e não abrir o site, o banco congela. Reativa com um clique, mas o susto é o
mesmo — e ele já avisou que susto é o problema.

**O que eu recomendo:** hospedagem barata (compromisso dele, ~R$ 25/mês, ele paga
no cartão dele) e o banco no plano gratuito **com um aviso claro na tela** quando
fizer 5 dias sem uso. Se o site dele crescer, o banco pago é R$ 25/mês também.

Não é economia de luxo: é o que separa "site de brinquedo" de "arquivo da vida dele".

---

## 2. Vozes grátis em português: a realidade é dura

> "aparecem umas 5 vozes, todas falando o mesmo trecho"
> "preciso de bastante voz em português, masculino principalmente"

Testei o melhor motor grátis que roda no navegador hoje (Kokoro, 82 milhões de
parâmetros, qualidade muito acima da voz de GPS). Ele tem **54 vozes** no total.

**Em português, são 3:**

| Voz | Gênero | Observação |
| --- | --- | --- |
| `pm_alex` | masculino | brasileiro |
| `pm_santa` | masculino | brasileiro |
| `pf_dora` | feminino | brasileira |

Não existem 5 vozes masculinas grátis em português. Existem duas. As outras 51 são
em inglês, espanhol, francês, hindi, italiano, japonês e chinês.

### O que isso faz com a tela de preview

A tela que ele desenhou (5 slots, mesmo trecho, comparar justo) **é a tela certa** —
mas com as vozes grátis ela mostraria 2 masculinas e 1 feminina. "Trocar por outra"
não teria pra onde trocar.

**Como eu resolvo sem mentir:**

- Os slots existem desde o começo, feitos para 5
- Hoje: 3 slots preenchidos (as 3 em português) + 2 slots vazios com o botão
  "trocar por outra" **desabilitado com a explicação na tela**: *"vozes grátis em
  português são só 3. Cola uma chave e os slots vazios enchem."*
- No dia que ele colar a chave paga, os 5 slots enchem sozinhos, com as pagas
  misturadas — que é exatamente o "motor híbrido" que ele pediu

Ou seja: a tela nasce pronta, o que falta é a chave. Isso é honesto e é o que ele
desenhou.

### Extra que dá pra fazer de graça

Dá para instalar um segundo motor grátis que tem **mais vozes em português** (o
Piper, da comunidade, com vozes treinadas por voluntários). O som é mais robótico
que o Kokoro, mas aumenta a variedade da comparação.

Custo: cada voz pesa ~60 MB e é baixada pelo navegador dele na primeira vez. Com
internet de celular boa, uns 20 segundos por voz. Com internet ruim, é sofrimento.

**Minha sugestão:** começar só com Kokoro (3 vozes, boa qualidade, leve), e o Piper
entra depois se ele quiser mais variedade antes de pagar chave.

---

## 3. Respiração, suspiro e "tempero": o que é real e o que é enfeite

O console que ele listou veio de anotação de alguém que conhece o **ElevenLabs** —
a melhor API de voz que existe hoje. Mas nem tudo que está naquela lista se aplica a
voz grátis, e tem um item que é pura fantasia:

| Controle da lista dele | Dá? | Como |
| --- | --- | --- |
| Velocidade | ✅ | Sim, funciona em qualquer motor |
| Pitch (grave/agudo) | ✅ | Sim, ajuste de tom na hora de gerar |
| Pausa entre parágrafo | ✅ | Sim, é o que mais muda a sensação de "narração" |
| Pausa entre frase | ✅ | Sim |
| Estabilidade | ✅ | Sim (controla o quanto a voz "varia") |
| Expressividade | ⚠️ | Só em voz paga. Grátis: efeito limitado |
| **Respiração** | ❌ | **Não existe como controle separado.** A respiração vem de fábrica dentro do modelo. Não tem botão que aumente |
| **Suspiro** | ❌ | **Não existe.** Mesma coisa — não é parâmetro |
| LUFS (volume de rádio) | ✅ | Sim, normalização de volume, dá pra fazer |
| Tempero / ambiente | ⚠️ | Dá um efeito leve (eco/reverb). Não é "tempero" de estúdio |
| Seed (repetir igual) | ✅ | Sim |
| Dicionário de pronúncia | ✅ | Sim, e é MUITO útil: ensina o site a falar nome próprio do jeito certo |

**O que eu digo pro Marcelo:** respiração e suspiro soam como "controle
profissional", mas são gerados pelo modelo, não ajustados por botão. Eu tiro esses
dois da tela e **entrego os outros todos funcionando** — com o número aparecendo
(`0.9`, não barrinha cega), que foi o que ele pediu.

E o que mais aproxima de "pessoa de verdade": **pausa entre parágrafo bem calibrada
+ velocidade um pouco abaixo de 1 + dicionário de pronúncia**. Isso muda mais o
resultado do que qualquer outro botão.

---

## 4. Clonagem da própria voz

> "se for caro ou complicado deixa pra depois, mas quero saber SE tem como"

**Tem como, e é a melhor notícia do briefing inteiro.** Mas com três ressalvas:

1. **É pago.** Clonagem boa não existe de graça. A referência é o ElevenLabs:
   ~US$ 5/mês no plano de entrada, e clonagem instantânea a partir de ~1 minuto de
   áudio. (Preço em dólar, varia com o câmbio — não cito valor fechado sem o Heron
   confirmar.)
2. **Precisa de áudio limpo.** Não é o fone ruim que ele usa hoje. Precisa de
   ~1 minuto de gravação sem ruído, sem eco de quarto, sem chiado. Um fone de R$ 80
   com microfone resolve. **Esse é o gargalo de verdade**, não o site.
3. **Precisa de autorização de voz.** A voz dele é dele — sem problema. Só não dá
   para clonar voz de outra pessoa (o serviço exige consentimento).

**Proposta:** o site nasce com o "cantinho da chave" pronto. Quando ele colar a
chave do ElevenLabs, aparece a opção "clonar minha voz" e ele sobe o áudio de 1
minuto. Não vou construir a clonagem agora — construo o lugar onde ela vai morar.

Sobre o fone: comprar um microfone decente é o melhor investimento do projeto
inteiro, melhor que qualquer função do site.

---

## 5. O que dá pra fazer — e é quase tudo

Confirmando item por item do que ele pediu:

| Pedido | Dá? |
| --- | --- |
| Colar texto grande → baixar WAV e MP3 | ✅ |
| Ouvir o **meu** trecho antes de gerar | ✅ (é o coração do projeto) |
| 5 vozes no mesmo trecho, comparação justa | ✅ (com a ressalva da seção 2) |
| Adotar / trocar / apagar voz, dar nome próprio | ✅ |
| Nome sugerido automático ("grave e pausada") e editável | ✅ |
| Salvar voz + estilo como um "perfil" | ✅ |
| Estilos prontos (Devocional Solene, Narração Épica, Rápido Zap) | ✅ |
| Nome do áudio sugerido pelo título, numerando o próximo | ✅ |
| Corretor de texto leve **com diff pra aprovar** | ✅ (e é só o básico — não reescreve frase, como ele pediu) |
| Login com senha + código de recuperação em .txt | ✅ |
| Histórico com data, nome e **de qual voz saiu** | ✅ |
| Lixeira de 7 dias com restaurar | ✅ |
| Abrir do celular e do PC do irmão, mesma coisa | ✅ |
| Funcionar liso no celular | ✅ (desenho mobile-first, como todos os meus) |
| Visual escuro âmbar, mesa de som, VU meter, waveform | ✅ |
| Nunca perder nada | ✅ **se** a hospedagem for paga (seção 1) |
| Motor híbrido com campo de chave | ✅ (o campo nasce vazio e pronto) |
| Respiração e suspiro como botão | ❌ (seção 3) |
| 5 vozes masculinas grátis em português | ❌ (existem 2) |
| Clonagem grátis | ❌ (deixo o lugar pronto) |

---

## 6. Como eu dividiria a entrega

Ele pediu "prazo sem pressa, mas queria usar esse mês". Sem prometer data, a ordem:

### Fase 1 — o que ele usa no primeiro dia
Estúdio (colar texto + controles com número + gerar), download WAV/MP3, as 3 vozes
grátis em português, preview comparando o trecho dele, salvar favorito com nome,
histórico, lixeira de 7 dias, login + código de recuperação.

**É aqui que ele já consegue gravar a série de 6 áudios.** O resto é refinamento.

### Fase 2 — o que faz parecer profissional
Estilos prontos, corretor com diff pra aprovar, sugestão de nome pelo título,
dicionário de pronúncia, dicionário de nomes próprios, mini-waveform por voz,
VU meter, normalização de volume (LUFS).

### Fase 3 — a chave paga e a clonagem
Motor híbrido ligado, 5 slots cheios, clonagem de voz própria, os controles que só
existem em voz paga (expressividade).

**O que eu NÃO construo agora e ele pode cobrar depois:** clonagem sem chave,
respiração como botão, mais de 2 vozes masculinas grátis em português. O resto do
briefing é entrega.

---

## 7. Três perguntas que decidem o resto

1. **Hospedagem:** ele topa ~R$ 25/mês no cartão dele? Sem isso, não consigo
   prometer "nunca perde nada" — e essa é a única promessa que ele fez questão de
   pedir.
2. **Série de 6 áudios:** os textos já estão escritos? Se sim, eu uso eles no teste
   real em vez de texto genérico. Testar com o texto dele é o que valida se a voz
   serve.
3. **Microfone:** se clonagem é o objetivo, ele tem como gravar 1 minuto em lugar
   silencioso? Se a resposta é não, clonagem vira fase 3 de qualquer jeito.

---

## 8. Sobre valor

Não é decisão minha — quem fecha é o Heron, dono do projeto. O que eu posso dizer é
o que está **dentro** e o que está **fora** da entrega, para ele precificar sem
prometer coisa que não existe:

**Dentro:** as 6 telas, motor grátis funcionando, preview comparativo, favoritos com
nome, histórico com voz de origem, lixeira, login com recuperação, corretor com
diff, estilos, dicionário, WAV+MP3, campo de chave pronto, mobile-first, deploy.

**Fora:** custo mensal de hospedagem/banco, chave de API paga (ElevenLabs ou
similar), microfone, e clonagem sem chave.
