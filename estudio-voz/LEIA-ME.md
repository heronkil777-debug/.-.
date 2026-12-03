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

## Cofre e login (ligados)
- Projeto Supabase próprio: `estudio-de-voz-marcelo` (`apulaldndlhtpcppxlkv`, us-east-1, free)
- Tabelas: `dono`, `sessao`, `tentativa`, `config`, `voz`, `audio`, `exclusao`
- Balde privado `audios` (50 MB por arquivo). Links assinados de 7 dias; ninguém abre sem sessão.
- RLS ligado e `anon`/`authenticated` sem acesso: só o servidor do Next (service_role) lê.
- **Senha** em bcrypt custo 11 (~200 ms por tentativa) + freio de 8 erros por 15 min por IP.
- Sessão: token de 32 bytes no cookie httpOnly; o banco guarda só o SHA-256 dele.
- **Código de recuperação**: 4 grupos de 4 (ex. `UTEP-JZEF-RPUS-UQHK`), bcrypt, **uso único**
  (ao usar, nasce outro e o antigo morre). Baixa em `.txt` no primeiro acesso.
- Sobe **MP3** para o cofre; **WAV** fica no aparelho (é de onde ele baixa).
- A subida roda em segundo plano (`lib/sync.ts`): a tela nunca espera a rede.

## Segurança — o que foi verificado
14 casos de API testados contra um Supabase falso que replica as rotas REST:
sem cookie 401 · senha errada 401 · senha certa 200 · criar senha 2ª vez 409 ·
código errado 401 · código certo 200 · **mesmo código de novo 401** · senha antiga morre.
Cofre: sobe 200 KB, lista com link assinado, lixeira, restaura, apaga de vez,
arquivo sai do balde e deixa trilha em `exclusao`. No navegador: áudio local de 2 s
virou MP3 de 2,06 s e subiu sozinho.

## Ainda não feito
- Campo da chave de voz paga está pronto na tela, mas o motor pago não está ligado.
- O login protege o cofre; se ele abrir o site offline, vê a cópia do aparelho.
