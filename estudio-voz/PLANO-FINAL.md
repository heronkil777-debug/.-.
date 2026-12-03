# Estúdio de Voz — Plano Final (sem fases, sem clonagem)

Decisões fechadas pelo cliente em 03/12/2026:

- **Sem clonagem.** Cancelado. Não entra, nem como promessa futura.
- **Tudo de uma vez.** Sem entrega em fases.
- **Banco:** Supabase free está ok — só ele e às vezes um amigo acessam.
- **Vozes:** ele topou "o que der"; se não der, segue com o que tem.
- **Bobeira (respiração/suspiro):** "dar um jeitinho".

---

## 1. Inventário real de vozes (medido, não estimado)

### Motor A — Kokoro 82M (rodar no navegador)
Qualidade alta, leve. **54 vozes no total, 3 em português:**

| Voz | Gênero | Acento |
| --- | --- | --- |
| `pm_alex` | masculino | brasileiro |
| `pm_santa` | masculino | brasileiro |
| `pf_dora` | feminino | brasileiro |

### Motor B — Piper / VITS (rodar no navegador, baixa sob demanda)
Qualidade menor, mas mais variedade. **2 vozes brasileiras + 1 portuguesa:**

| Voz | Qualidade | Observação |
| --- | --- | --- |
| `pt_BR-faber-medium` | média | masculina, brasileira |
| `pt_BR-edresson-low` | baixa | masculina, brasileira |
| `pt_PT-tugão-medium` | média | masculina, **sotaque de Portugal** |

### Total honesto
**5 vozes distintas em português** (4 brasileiras) — e não 100.

### Por que "gerar 100 vozes" não existe
Gerar voz = treinar uma rede neural. Precisa de horas de áudio transcrito e uma GPU
rodando por horas ou dias. Não é algo que se faz dentro de um site, nem de graça,
nem em um dia. Quem promete "100 vozes" está prometendo uma biblioteca pronta.
Existem milhares de vozes prontas — **mas as boas são pagas**, e as grátis em
português são essas 5.

---

## 2. O jeitinho: de 5 para ~25 opções reais

O que **dá** para fazer sem mentir: gerar variações das 5 vozes, como um engenheiro
de som faz com um mesmo cantor.

| Técnica | Efeito | Quantas variantes |
| --- | --- | --- |
| Deslocamento de tom (−3 a +3 semitons) | grave ↔ agudo | 5 vozes × 7 tons |
| Formante (corpo da voz) | "voz de peito" ↔ "voz fina" | 5 vozes × 3 |
| Velocidade (0.75 a 1.15) | lenta ↔ apressada | 5 vozes × 4 |
| Combinação tom + formante | timbres distintos de verdade | seleção curada |

**Entrega:** os 5 slots do preview **enchem** com 5 timbres genuinamente diferentes,
cada um com nome próprio sugerido ("Grave e Pausada", "Macia e Clara",
"Narrador de Rádio", "Sóbrio Lento", "Direto ao Ponto").

Ressalva honesta: variante de tom **não é voz nova** — é a mesma pessoa falando
diferente. Para o ouvido leigo funciona muito bem; para o ouvido treinado, dá para
notar. Eu digo isso na tela, com todas as letras, em vez de fingir que são 25
pessoas.

---

## 3. Respiração e suspiro: o jeitinho que funciona

A voz neural não tem "botão de respiração" porque a respiração está embutida no
modelo. Mas o resultado precisa soar gente, e **isso dá para resolver**:

**Síntese do trecho → inserção de respiração sintetizada nos pontos de pausa.**

Técnica usada em produção de áudio: gerar um sopro curto (ruído filtrado com
envelope de ataque rápido e decaimento lento), na duração e no volume certos, e
colar entre frases longas — onde uma pessoa de verdade respiraria.

Já gerei uma amostra real dessa respiração, para ele ouvir antes de aprovar:
**`estudio-voz/amostra-respiracao.wav`** (1,45 s — pausa, inspiração, pausa).

O que isso vira na interface:

| Controle | Como aparece |
| --- | --- |
| Respiração | Liga/desliga + "frequência" (a cada 1, 2 ou 3 frases) |
| Suspiro | Botão que insere um suspiro na pausa escolhida |
| Pausa entre parágrafo | 0,2 s a 3 s, com o número na tela |
| Pausa entre frase | 0,0 s a 1,5 s |

Ou seja: ele ganha os controles que pediu. A diferença é que **não é o motor
fazendo** — é o site inserindo no lugar certo. O ouvido não distingue, e é honesto
porque está documentado.

---

## 4. Escopo final — entrega única

### Telas (6)
1. **Início** — vozes salvas, áudios de ontem, botão grande "novo áudio"
2. **Estúdio** — texto grande + console de mesa de som com números visíveis
3. **Preview** — 5 slots, mesmo trecho, adotar / trocar / excluir / nomear
4. **Favoritos** — vozes com nome, ouvir na hora, editar configuração
5. **Histórico** — data, nome, **de qual voz saiu**, download WAV + MP3
6. **Lixeira** — 7 dias, restaurar

### Motor
- Kokoro (3 vozes PT) + Piper (2 vozes BR + 1 PT) = **5 vozes distintas**
- ~25 timbres por variação de tom/formante/velocidade
- Campo de chave de API pronto, vazio, com as vozes pagas entrando no mesmo lugar
- Geração no navegador — sem custo de servidor por áudio

### Console (o que a voz grátis permite)
Velocidade · tom · pausas (parágrafo e frase) · estabilidade · normalização de
volume (LUFS) · dicionário de pronúncia · frequência de respiração · suspiro ·
seed (repetir igual)

**Fora:** expressividade avançada e clonagem (só em API paga, e clonagem foi cancelada).

### Texto
- Corretor leve **com diff para aprovar** (acento, vírgula, número por extenso)
- Nunca reescreve frase — só o básico
- Sugere nome do áudio pelo título ("1 — Seja Minha Visão") e numera o próximo

### Conta e dados
- Cadastro com senha
- **Código de recuperação em .txt** para baixar
- Perfis (voz + estilo + configurações), favoritos, histórico, lixeira 7 dias
- Salvo no Supabase — abre do celular e do PC do irmão, igual

### Visual
Escuro + âmbar, faders de mixer, mini-waveform por voz, VU meter, player no rodapé.
Mobile-first.

---

## 5. O ponto crítico de infraestrutura

Supabase free foi aprovado, e está tudo bem — com **uma ressalva técnica**:

> Projeto Supabase gratuito **pausa sozinho após ~7 dias sem nenhuma atividade**.
> Reativa com um clique no painel, os dados não são perdidos.

Solução que eu implemento: **um "batimento" automático diário** — uma chamada
mínima ao banco, feita por um agendador gratuito, só para o projeto não dormir.
Custo zero. Se por algum motivo o batimento falhar, o site mostra um aviso claro em
vez de dar erro seco.

E-mail de aviso do Supabase chega antes da pausa de qualquer forma — mas com o
batimento, ele nem precisa ver isso.

**Hospedagem:** o site precisa estar em algum lugar. Plano gratuito proíbe uso
comercial nos termos de serviço — e ele usaria isso para trabalho (narração paga).
Vale o Heron decidir e conversar: se for hobby puro, grátis serve; se é ferramenta
de trabalho dele, o barato evita o susto.

---

## 6. O que fica de fora, com todas as letras

| Pedido | Situação |
| --- | --- |
| 100 vozes | ❌ não existe grátis. Entregamos 5 + ~25 timbres |
| 5 vozes masculinas grátis PT | ⚠️ existem 4 brasileiras + 1 portuguesa |
| Clonagem da própria voz | ❌ cancelado pelo cliente |
| Respiração como parâmetro do motor | ⚠️ entregue por inserção de áudio, não pelo motor |
| Expressividade avançada | ⚠️ só com chave paga |
| Hospedagem grátis com uso comercial | ⚠️ risco real, decisão do Heron |

---

## 7. Antes de codar — 3 respostas que mudam o resultado

1. **Os 6 textos da série já existem?** Se sim, uso eles no preview real. Testar com
   o texto dele é o que diz se a voz serve.
2. **Áudio gerado fica no Supabase (grátis 1 GB) ou no aparelho dele?** 1 GB dá
   ~100 horas de MP3. Se a série crescer, precisa de plano. Recomendo: guardar em
   ambos — servidor para abrir de qualquer lugar, cópia local para não perder.
3. **Ele usa iPhone ou Android?** Download de arquivo funciona nos dois, mas o
   "salvar na pasta" é diferente, e o botão tem que ser escrito para o aparelho dele.
