# TAMPA

Um AppImage para Arch Linux que **faz o que você descreve em português**.

Você escreve o que quer, o TAMPA traduz para uma configuração, gera o script,
mostra o script e aplica na sua máquina (serviço de usuário do systemd e, se
você pedir, autostart). Nada de sudo, nada de conta em nuvem, nada de telemetria.

```bash
./TAMPA-x86_64.AppImage "quando a memória passar de 80%, fecha as abas
esquecidas há mais de meia hora; em crítico, fecha o que mais consome"
```

O que sai disso:

```
TAMPA · entendi assim:
  pedido:  "quando a memória passar de 80%, fecha as abas esquecidas..."
  · fecha de verdade
  · quem cai primeiro: o mais antigo
  · olhando a RAM
  · limite de RAM em 80%
  · aba esquecida depois de 30 minutos
  · procura abas no Firefox (o Chromium precisa de extensão)

  modo FECHAR_ABAS · RAM 80% · CPU 70% · ocioso 30 min · fecha de verdade: sim

script gerado (nada foi aplicado):
  ...
```

Aplicar é um passo separado e explícito:

```bash
./TAMPA-x86_64.AppImage "quando a memória passar de 80%, ..." --aplicar
```

## O que ele instala

| Peça | Onde |
| --- | --- |
| configuração | `~/.config/tampa/config.json` |
| serviço de usuário | `~/.config/systemd/user/tampa.service` |
| autostart (se pedido) | `~/.config/autostart/tampa.desktop` |
| histórico de ações | `~/.local/state/tampa/` |

O serviço roda como **você** (`systemd --user`), com `Nice=5` e I/O ocioso: ele
não compete com o que você está fazendo. Para desfazer:

```bash
./TAMPA-x86_64.AppImage --remover
```

## Como ele decide

Três níveis de pressão, medidos no `/proc` a cada 2 segundos:

| nível | quando | o que acontece |
| --- | --- | --- |
| `ok` | abaixo dos limites | nada |
| `cheio` | RAM ≥ 78% ou CPU ≥ 70% | cai a **aba esquecida** mais antiga |
| `critico` | RAM ≥ 90% ou CPU ≥ 90% | cai o **maior consumidor** |

Modos: `FECHAR_ABAS` (padrão, foca no que você esqueceu), `GERENCIAR` (cuida do
processo inteiro) e `AVISAR` (não fecha nada, só registra e mostra).

### Sobre fechar abas

Abrir aba viva é destrutivo — dá para perder um formulário pela metade. Então:

* o TAMPA **lê** o `sessionstore` do Firefox (só leitura, sem tocar no perfil)
  para saber quais abas estão paradas há quanto tempo;
* quando decide agir numa aba, ele **arquiva a URL em markdown** em
  `~/.local/state/tampa/abas/` e avisa — a aba não é morta;
* em nível crítico, o alvo é o **processo** que mais consome (janela inteira);
* Chromium/Chrome não expõem as abas sem extensão: neles o TAMPA trata a
  janela, não a aba. Ele avisa isso quando você pede por navegador.

### Quem nunca é tocado

`systemd`, `dbus-daemon`, `Xorg`, `Xwayland`, `kwin_wayland`, `gnome-shell`,
`plasmashell`, `pipewire`, `wireplumber`, `xdg-desktop-portal`, `sshd`, o próprio
`tampa`. A lista fica em `protegidos`, na configuração.

## O painel

Sem argumentos, num terminal, abre o painel:

```
TAMPA · 28/11 07:11:30
  RAM    7% (283/3939 MB) · CPU    0% · carga 0.17 · swap   0%
  nível: OK   modo: FECHAR_ABAS   ação: não
  porque: pressão dentro do combinado

  tipo       app                 mb    cpu   ocioso  alvo
  app        bash                 3     0%    agora
```

Fora do terminal (menu do sistema), ele abre um terminal sozinho e, se não
houver nenhum, cai para uma leitura em texto.

## Ver antes de agir

```bash
./TAMPA-x86_64.AppImage --vigiar --uma-vez --simular      # não faz nada, só mostra
./TAMPA-x86_64.AppImage --vigiar --uma-vez --simular --teste-pressao critico
./TAMPA-x86_64.AppImage "sua frase" --aplicar --simular   # mostra o script sem aplicar
./TAMPA-x86_64.AppImage "sua frase" --gerar-script ~/tampa.sh
bash ~/tampa.sh --conferir                                # o script também sabe se explicar
```

## O que a frase entende

| você escreve | vira |
| --- | --- |
| "memória/RAM acima de 85%" · "cpu acima de 90%" | limites de pressão |
| "abas esquecidas/paradas há meia hora" · "há 2 horas" | tempo de ociosidade |
| "o mais antigo" · "o que mais consome" | ordem da fila |
| "fecha/mata/derruba" · "só avisa/não fecha nada" | modo |
| "junto com o sistema" · "sobe automaticamente" | autostart |
| "firefox" · "chrome/chromium" | qual navegador ler |

O que não for reconhecido aparece como aviso (`!`) na saída — melhor assumir o
padrão e dizer do que inventar.

## Instalar

Pré-requisitos no Arch: `python` (o resto é biblioteca padrão).

```bash
# se você baixou o AppImage
chmod +x TAMPA-x86_64.AppImage
./TAMPA-x86_64.AppImage --aplicar

# ou, para ter o comando no PATH
mkdir -p ~/.local/bin && mv TAMPA-x86_64.AppImage ~/.local/bin/tampa
```

## Compilar do zero

```bash
python3 build/empacotar.py
```

Isso compila o runtime em C (`build/runtime.c`), monta o AppDir e gera a imagem
squashfs — **sem** `mksquashfs` e **sem** root: a imagem é escrita em Python
puro (`packaging/imagem.py`). Precisa só de `gcc` e da `zlib`.

O runtime procura a imagem depois do ELF e tenta, em ordem: montar pelo kernel
(dispositivo de laço), montar por FUSE (`/dev/fuse`) e, se nada funcionar,
**extrair para um diretório temporário e rodar**. `TAMPA_VERBOSO=1` mostra qual
caminho foi usado; `TAMPA_MODO_MONTAGEM=extrair` força o último.

Testes:

```bash
python3 -m unittest discover -s testes -t . -v
```

## Estrutura

```
tampa/nucleo.py       medição (/proc), abas do Firefox, decisão, execução
tampa/pedido.py       português → receita → script → aplicação
tampa/cli.py          painel curses, argumentos, serviço de usuário
build/runtime.c       runtime do AppImage (loop, FUSE, extração)
build/empacotar.py    compila o runtime e monta o AppImage
packaging/imagem.py   escritor de squashfs 4.0 em Python puro
testes/               41 testes, sem rede e sem root
```

## Limites, sem rodeio

* **Chromium** não expõe abas: sem extensão, o TAMPA não sabe o que está parado
  dentro da janela.
* O `sessionstore` do Firefox é um retrato do momento — abas abertas depois da
  última gravação só aparecem no próximo retrato.
* Fechar processo é irreversível. Por isso o padrão é simular/arquivar, e o
  `--fechar` é opt-in.
* O caminho FUSE depende de `/dev/fuse`; em ambiente sem FUSE o TAMPA extrai e
  roda, o que custa alguns segundos na primeira execução.
