# Estúdio de Voz — Marcelo

## No ar
https://estudio-de-voz-gamma.vercel.app

## As 7 telas
| Rota | O que faz |
|---|---|
| `/` | Início: últimos áudios e atalhos |
| `/estudio` | Cola o texto, ajusta o console, revisa o corretor, gera WAV e MP3 |
| `/preview` | 5 slots com o **mesmo trecho seu**; adotar (nomear) / trocar / excluir |
| `/favoritos` | Suas vozes nomeadas, com ajustes e frase de teste |
| `/historico` | Data, nome **e de qual voz saiu**; busca e filtro por voz |
| `/lixeira` | 7 dias de arrependimento, restaurável |
| `/ajustes` | Chave de API (vazia), backup/restauração, código de recuperação |

## Como a voz funciona
Roda **no navegador do aparelho** (kokoro-js + vits-web). O modelo (~90 MB) é baixado
uma vez e fica em cache — depois gera sem internet. O áudio nunca sai do aparelho.

- 6 vozes em português (Alex, Santa, Dora, Faber, Edresson, Tugão)
- 6 timbres por voz (natural, grave, narrador, clara, direto, solene)
- 3 presets: Devocional Solene, Narração Épica, Rápido Zap
- Console com número: velocidade, tom, pausa parágrafo, pausa frase, respiração,
  suspiro, normalização, timbre e seed
- Respiração e suspiro: sopro sintetizado inserido nas pausas (não é parâmetro do motor)
- Saída: WAV PCM 16 mono a −1 dBFS e MP3 128 kbps pelo LAME

## Corretor
Mostra **o que vai mudar** lado a lado (diff de verdade) e nunca reescreve a frase:
espaço antes de pontuação, abreviação de zap (vc/pq), ponto final, caixa alta.
Título em caixa alta é preservado — é escolha dele.

## Nome do áudio
"1 — SEJA MINHA VISÃO" (número do título, sem zero à esquerda). Capa da série
(sem número no título) não ganha número. Editável, e o que ele digitar manda.

## O que falta para o login
O Estúdio hoje abre direto, sem senha — tudo fica no aparelho. O login com senha +
código de recuperação em `.txt` entra junto com o banco na nuvem; o campo da chave
de voz paga já está pronto e vazio.
