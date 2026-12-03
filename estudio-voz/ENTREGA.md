# ESTÚDIO DE VOZ — entrega do Marcelo

Atualizado em 03/12/2026 · branch `arena/8fee6a4c-repo`

## No ar
**https://estudio-de-voz-gamma.vercel.app**

## O que é
Site pessoal de texto→fala em português. Ele cola o texto, escolhe a voz, ouve antes
de gerar e baixa em WAV e MP3. Feito no celular, que é onde ele trabalha.

## As 7 telas
| Rota | O que faz |
|---|---|
| `/` | Início: últimos áudios e atalhos |
| `/estudio` | Cola o texto, ajusta o console, revisa, gera WAV e MP3 |
| `/preview` | 5 slots com o **mesmo trecho do texto dele**; adotar / trocar / excluir |
| `/favoritos` | Vozes nomeadas, com frase de teste |
| `/historico` | Data, nome **e de qual voz saiu**; busca e filtro |
| `/lixeira` | 7 dias de arrependimento, restaurável |
| `/ajustes` | Cofre, chave paga, backup, código de recuperação |

## Como a voz funciona
Roda **no navegador do aparelho** (kokoro-js + vits-web). O modelo (~90 MB) baixa uma
vez e fica em cache — depois gera sem internet. O texto dele não sai do aparelho.

- 6 vozes em português: Alex, Santa, Dora, Faber, Edresson, Tugão
- 6 timbres por voz: natural, grave, narrador, clara, direto, solene
- 3 presets: Devocional Solene, Narração Épica, Rápido Zap
- Console numérico: velocidade, tom, pausa parágrafo, pausa frase, respiração,
  suspiro, normalização, timbre e seed
- Respiração e suspiro: sopro sintetizado inserido nas pausas
- Saída: WAV PCM 16 mono a −1 dBFS + MP3 128 kbps (LAME)

## Corretor
Mostra o que vai mudar lado a lado, com diff real, e **nunca reescreve a frase**:
espaço antes de pontuação, abreviação de zap (vc/pq), ponto final, caixa alta.
Título em caixa alta é preservado — é escolha dele.

## Nome do áudio
`1 — SEJA MINHA VISÃO` — o número vem do título, sem zero à esquerda. A capa da
série (título sem número) não recebe número, para não colidir com a faixa 1.
É editável, e o que ele digitar manda.

## Cofre e login
- Supabase **próprio**: projeto `estudio-de-voz-marcelo` (`apulaldndlhtpcppxlkv`, us-east-1, free).
  Não compartilha banco com nenhum outro cliente.
- Tabelas: `dono`, `sessao`, `tentativa`, `config`, `voz`, `audio`, `exclusao`
- Balde privado `audios` (50 MB por arquivo), link assinado de 7 dias
- RLS ligado; `anon`/`authenticated` sem acesso. Só o servidor do Next (service_role) lê.
- **Senha** em bcrypt custo 11 + trava de 8 erros por 15 min por IP
- Sessão: token de 32 bytes em cookie `httpOnly`; o banco guarda só o SHA-256
- **Código de recuperação** de uso único, baixado em `.txt` no primeiro acesso
- Sobe **MP3** para o cofre; **WAV** fica no aparelho
- Subida em segundo plano: a tela nunca espera a rede

## O que foi verificado (e como)
- WAV: PCM 16, mono, 24 kHz, −1 dBFS exato
- MP3: frames LAME válidos, 128 kbps (verificado no arquivo que chegou no balde)
- Respiro: pico 0,047 — sopro, não estouro
- 14 casos de API contra um Supabase local que replica as rotas REST:
  sem sessão 401 · senha errada 401 · senha certa 200 · criar senha 2ª vez 409 ·
  código errado 401 · código certo 200 · **mesmo código de novo 401** ·
  senha antiga morre após recuperação
- Cofre: subiu, listou com link, lixeira, restaurou, apagou de vez, arquivo saiu do
  balde e deixou trilha em `exclusao`
- No navegador: áudio local de 2 s virou MP3 de 2,06 s e subiu sozinho
- Pacote desta pasta: instalado e compilado do zero (`npm ci` + `npm run build`), sem
  `node_modules`, sem `.next`, sem `.env`, sem nenhuma chave dentro

## Pendências conhecidas
1. **Publicação do último ajuste**: a Vercel barrou por limite diário do plano grátis
   (`402 — more than 100 deploys/day`). O build está READY como preview; falta promover
   ao endereço oficial quando o limite liberar.
2. Campo da **chave de voz paga** está na tela, mas o motor pago não está ligado —
   colar a chave hoje só guarda a chave.
3. Login definido no primeiro acesso por ele mesmo (senha + código `.txt`).

## Variáveis de ambiente (Vercel)
`SUPABASE_URL` · `SUPABASE_SERVICE_ROLE_KEY` (sensitive) · `ONNXRUNTIME_NODE_INSTALL_CUDA=skip`
