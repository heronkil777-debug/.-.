"""TAMPA — interface: dashboard curses, CLI, instalação como serviço de usuário."""

from __future__ import annotations

import argparse
import json
import locale
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

from . import nucleo, pedido
from .nucleo import Alvo, Coletor, Decisao, Motor, executar

LARANJA = "#ff5a1f"

# ---------------------------------------------------------------- utilitários

def _tty() -> bool:
    return sys.stdout.isatty() and sys.stdin.isatty()


def _cor(codigo: str, tty: bool | None = None) -> str:
    if tty is None:
        tty = _tty() and os.environ.get("NO_COLOR") is None
    return f"\033[{codigo}m" if tty else ""


def _arred(n: float, casas: int = 0) -> str:
    return f"{n:,.{casas}f}".replace(",", ".")


# meios-blocos: funcionam em qualquer fonte monoespaçada (os "░" viravam
# quadradinhos vazios em várias fontes de terminal)
_BLOCOS = " ▏▎▍▌▋▊▉█"


def barra(fracao: float, largura: int = 22, vazio: str = "·") -> str:
    """Barra de progresso com oitavos de bloco, sem depender de fonte especial."""
    fracao = max(0.0, min(1.0, fracao))
    oitavos = int(round(fracao * largura * 8))
    cheios, resto = divmod(oitavos, 8)
    texto = "█" * cheios
    if resto and cheios < largura:
        texto += _BLOCOS[resto]
        cheios += 1
    return texto + vazio * max(0, largura - cheios)


def nivel_marca(nivel: str) -> str:
    return {"ok": "O", "cheio": "!", "critico": "!!"}.get(nivel, "?")


# ------------------------------------------------------------------ relatório

def relatorio_texto(motor: Motor, decisao: Decisao) -> str:
    p = decisao.pressao
    linhas = [
        f"TAMPA · {time.strftime('%d/%m %H:%M:%S')}",
        f"  {p.resumo()}",
        f"  nível: {decisao.nivel.upper()}   modo: {decisao.modo}   "
        f"ação: {'SIM' if decisao.executar else 'não'}",
        f"  porque: {decisao.porque}",
        "",
        f"  {'tipo':<10} {'app':<14} {'mb':>7} {'cpu':>6} {'ocioso':>8}  alvo",
    ]
    for a in sorted(motor.alvos, key=lambda x: x.rss, reverse=True)[:14]:
        marca = "←" if decisao.alvo and a.chave == decisao.alvo.chave else " "
        linhas.append(
            f"  {a.tipo:<10} {a.app[:14]:<14} {_arred(a.mb):>7} {a.cpu:5.0f}% "
            f"{a.ocioso_txt:>8}  {marca} {a.titulo[:48]}"
        )
    return "\n".join(linhas)


def relatorio_json(motor: Motor, decisao: Decisao) -> str:
    dados = {
        "quando": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "nivel": decisao.nivel,
        "modo": decisao.modo,
        "executar": decisao.executar,
        "porque": decisao.porque,
        "pressao": {
            "ram": round(decisao.pressao.ram, 4),
            "cpu": round(decisao.pressao.cpu, 4),
            "swap": round(decisao.pressao.swap, 4),
            "ram_mb": decisao.pressao.ram_mb,
            "total_mb": decisao.pressao.total_mb,
            "nproc": decisao.pressao.nproc,
            "carga": round(decisao.pressao.carga, 3),
        },
        "acao": {
            "tipo": decisao.alvo.tipo if decisao.alvo else None,
            "app": decisao.alvo.app if decisao.alvo else None,
            "titulo": decisao.alvo.titulo if decisao.alvo else None,
            "chave": decisao.alvo.chave if decisao.alvo else None,
        },
        "abas": len([a for a in motor.alvos if a.tipo == "aba"]),
        "alvos": [a.linha() for a in motor.alvos],
    }
    return json.dumps(dados, ensure_ascii=False, indent=2)


# ----------------------------------------------------------------- dashboard

def _pares(curses) -> None:
    """Define as cores sem quebrar em terminal de 8, 16 ou 256 cores."""
    try:
        curses.start_color()
        curses.use_default_colors()
    except curses.error:
        return
    muitas = curses.COLORS >= 256

    def cor(rgb: int, simples: int) -> int:
        return rgb if muitas else min(simples, max(curses.COLORS - 1, 0))

    laranja = cor(202, curses.COLOR_RED)
    ambar = cor(214, curses.COLOR_YELLOW)
    cinza = cor(244, curses.COLOR_WHITE)
    branco = cor(231, curses.COLOR_WHITE)
    vermelho = cor(203, curses.COLOR_RED)
    fundo = -1
    try:
        init = curses.init_pair
        init(1, laranja, fundo)    # acento
        init(2, cinza, fundo)      # secundário
        init(3, branco, fundo)     # texto
        init(4, vermelho, fundo)   # crítico
        init(5, ambar, fundo)      # atenção
        init(6, curses.COLOR_BLACK, laranja)   # tarja do cabeçalho
    except curses.error:
        pass


def _colunas(maxx: int) -> dict:
    """Posições e larguras das colunas; em terminal estreito, esconde as menos úteis."""
    visiveis = ["tipo", "app", "mb", "cpu", "ocioso"]
    if maxx < 64:
        visiveis.remove("ocioso")      # o tempo ocioso volta no ALVO/rodapé
    if maxx < 52:
        visiveis.remove("tipo")
    larguras = {"tipo": 10, "app": 20, "mb": 8, "cpu": 5, "ocioso": 8}
    minimos = {"tipo": 7, "app": 8, "mb": 5, "cpu": 4, "ocioso": 5}
    vao, sobra_alvo = 2, 10

    def total() -> int:
        return 1 + sum(larguras[n] for n in visiveis) + vao * (len(visiveis) - 1)

    while total() + sobra_alvo > maxx:
        candidatas = [n for n in visiveis if larguras[n] > minimos[n]]
        if not candidatas:
            break
        gorda = max(candidatas, key=lambda k: larguras[k] - minimos[k])
        larguras[gorda] -= 1

    col: dict = {"visiveis": visiveis, "larguras": {}}
    x = 1
    for n in visiveis:
        col[n] = x
        col["larguras"][n] = larguras[n]
        x += larguras[n] + vao
    col["alvo"] = x
    col["larguras"]["alvo"] = max(6, maxx - x - 1)
    return col


def _mb(valor: float, largura: int = 8) -> str:
    """MB sem estourar a coluna: 1.248, 999, e 1.2k quando não cabe."""
    texto = _arred(valor)
    if len(texto) <= largura:
        return texto
    if valor >= 1000:
        return f"{valor / 1000:.1f}k"
    return texto[:largura]


def _encurtar(texto: str, limite: int) -> str:
    texto = texto or ""
    return texto if len(texto) <= limite else texto[:limite - 1] + "…"


def _cor_da_linha(a) -> int:
    """Cor por gravidade: o que trava a máquina fica laranja, o resto é texto."""
    if a.cpu >= 150:
        return 4                          # crítico
    if a.cpu >= 60 or a.mb >= 2048:
        return 5                          # atenção
    if a.tipo == "navegador":
        return 2
    return 3


def _somar(win, y: int, x: int, texto: str, par: int = 3, largura: int | None = None) -> None:
    maxy, maxx = win.getmaxyx()
    if y < 0 or y >= maxy or x >= maxx:
        return
    if largura:
        texto = texto[: max(0, largura)]
    try:
        win.addstr(y, x, texto[: max(0, maxx - x - 1)], curses_color(par))
    except Exception:
        pass


def curses_color(par: int) -> int:
    import curses
    try:
        return curses.color_pair(par)
    except Exception:
        return 0


def _confirma(stdscr, pergunta: str) -> bool:
    import curses
    maxy, maxx = stdscr.getmaxyx()
    y = maxy // 2
    largura = min(maxx - 4, max(len(pergunta) + 4, 46))
    try:
        win = curses.newwin(5, largura, y - 2, max(0, (maxx - largura) // 2))
    except curses.error:
        return False
    win.attron(curses.color_pair(4))
    win.box()
    win.attroff(curses.color_pair(4))
    win.addstr(1, 2, pergunta[: largura - 4], curses.color_pair(3))
    win.addstr(3, 2, "Enter confirma · Esc cancela", curses.color_pair(2))
    win.refresh()
    while True:
        tecla = win.getch()
        if tecla in (10, 13, ord("s"), ord("S")):
            return True
        if tecla in (27, ord("n"), ord("N"), ord("q")):
            return False


AJUDA = [
    "TAMPA — fecha o que se esqueceu, nunca o que você usa",
    "",
    "  q / esc   sai do painel",
    "  j / ↓     desce a lista",
    "  k / ↑     sobe a lista",
    "  enter     age no alvo marcado (fecha o app ou arquiva a aba)",
    "  f         liga/desliga fechar de verdade (padrão: só avisa)",
    "  m         alterna o modo (AVISAR / GERENCIAR / FECHAR_ABAS)",
    "  o         troca a ordem (mais_antiga / maior_consumo)",
    "  s         salva a configuração em ~/.config/tampa/config.json",
    "  r         recalcula agora",
    "",
    "  abas: lidas do sessionstore do Zen/Firefox sem abrir o navegador.",
    "  protegidos: systemd, pipewire, o compositor e o próprio TAMPA.",
    "  pressione qualquer tecla para voltar",
]


def _ajuda(stdscr):
    stdscr.timeout(-1)
    maxy, maxx = stdscr.getmaxyx()
    stdscr.erase()
    for i, linha in enumerate(AJUDA[:maxy]):
        _somar(stdscr, i, 1, linha, 1, maxx - 2)
    stdscr.refresh()
    stdscr.getch()
    stdscr.timeout(1000)


def dashboard(cfg_path: Path | None = None) -> int:
    import curses

    locale.setlocale(locale.LC_ALL, "")
    motor = Motor(nucleo.carregar_config(cfg_path))
    estado = {"rolagem": 0, "selecao": 0, "aviso": ""}

    def desenhar(stdscr, decisao: Decisao) -> None:
        maxy, maxx = stdscr.getmaxyx()
        if estado.get("tamanho") != (maxy, maxx):
            # terminal redimensionado (ou primeira tela): repinta tudo, senão
            # sobram pedaços do quadro anterior nas bordas
            stdscr.clearok(True)
            estado["tamanho"] = (maxy, maxx)
        stdscr.erase()
        p = decisao.pressao
        cfg = motor.cfg

        # tarja
        titulo = " TAMPA "
        _somar(stdscr, 0, 0, "  ", 2)
        _somar(stdscr, 0, 2, titulo, 4)
        _somar(stdscr, 0, 2 + len(titulo),
               " fecha o que se esqueceu · nunca o que você está usando", 2, maxx - 4)

        # pressão
        cor_nivel = {"ok": 1, "cheio": 5, "critico": 4}[decisao.nivel]
        largura_barra = max(8, min(22, maxx - 46))
        x_num = 3 + largura_barra + 2          # números colados na barra, sem buraco
        for linha, rotulo, valor, extra, cor in (
                (2, "RAM", p.ram, f"{p.ram_mb:>5}/{p.total_mb} MB", cor_nivel),
                (3, "CPU", p.cpu, f"carga {p.carga:4.2f} · {p.nproc} núcleos", cor_nivel),
                (4, "SWAP", p.swap, "", 5 if p.swap > 0.2 else 3)):
            _somar(stdscr, linha, 1, f"{rotulo:<5}", 2)
            # trilho em cinza, só a parte preenchida recebe a cor do nível:
            # a barra inteira colorida virava uma tarja chapada na tela
            cheia = barra(valor, largura_barra, vazio="·")
            corte = len(cheia.rstrip("·"))
            _somar(stdscr, linha, 1 + 5, cheia[:corte], cor)
            _somar(stdscr, linha, 1 + 5 + corte, cheia[corte:], 2, largura_barra - corte)
            texto = f"{valor * 100:5.1f}%" + (f"  {extra}" if extra else "")
            _somar(stdscr, linha, x_num, texto, 3, maxx - x_num - 1)

        # limites (só quando há altura para isso)
        compacto = maxy < 20
        if not compacto:
            _somar(stdscr, 6, 1,
                   f"cheio em RAM {cfg['ram'] * 100:.0f}% / CPU {cfg['cpu'] * 100:.0f}%   "
                   f"crítico em {cfg['ram_critica'] * 100:.0f}% / {cfg['cpu_critica'] * 100:.0f}%   "
                   f"esquecida após {cfg['ocioso'] // 60} min   cooldown {cfg['cooldown']}s", 2)

        # colunas calculadas: nada de largura fixa que gruda número em número
        col = _colunas(maxx)
        ha_ocioso = any(a.tipo == "aba" for a in motor.alvos)
        total_ram = decisao.pressao.ram_total or 1
        ha_gordo = any(a.rss / total_ram >= 0.10 for a in motor.alvos)
        topo_tabela = 8 if compacto else 10
        y = topo_tabela - 2
        for nome, titulo in (("tipo", "TIPO"), ("app", "APP"), ("mb", "MB"),
                             ("cpu", "CPU"), ("ocioso", "OCIOSO")):
            if nome not in col["visiveis"]:
                continue
            if nome == "ocioso" and not ha_ocioso:
                titulo = "MEM" if ha_gordo else "  "
            _somar(stdscr, y, col[nome], _encurtar(titulo, col["larguras"][nome]), 2)
        _somar(stdscr, y + 0, 0, "", 2)
        _somar(stdscr, y, col["alvo"], "O QUE É", 2, col["larguras"]["alvo"])

        ordem = nucleo.ordem_da_tela(motor.alvos, {"_escolhido": decisao.alvo})
        ybase = maxy - 4
        reserva = 0 if compacto else 3      # 2 linhas de resumo + 1 de folga
        visiveis = max(1, ybase - topo_tabela - reserva)
        # se a lista é curta, o resumo sobe para logo depois dela (já é assim);
        # se é longa, a tabela usa tudo o que o rodapé não precisa
        estado["rolagem"] = max(0, min(estado["rolagem"], max(0, len(ordem) - visiveis)))
        estado["selecao"] = max(0, min(estado["selecao"], max(0, len(ordem) - 1)))
        if (len(ordem) > visiveis and col["larguras"]["alvo"] >= 26
                and len(ordem) < 100):
            _somar(stdscr, y, col["alvo"] + col["larguras"]["alvo"] - 15,
                   f"{len(ordem)} alvos · j/k", 2, 15)
        elif False:
            _somar(stdscr, y, col["alvo"],
                   f"{len(ordem)} alvos · j/k rola", 2, col["larguras"]["alvo"])
        for i, a in enumerate(ordem[estado["rolagem"]: estado["rolagem"] + visiveis]):
            indice = i + estado["rolagem"]
            linha = topo_tabela + i
            escolhido = decisao.alvo is not None and a.chave == decisao.alvo.chave
            cursor = indice == estado["selecao"]
            cor = _cor_da_linha(a)
            larg = col["larguras"]
            # o cursor ocupa a primeira coluna visível, empurrando o tipo:
            # antes o "▸" na coluna 0 fazia o TIPO invadir o APP ("abaO")
            deslocamento = 1 if cursor else 0
            primeira = col["visiveis"][0]
            # sem "▸": em fonte que não cobre U+25B8 ele virava "-". O cursor
            # agora é o vazio antes do tipo (o terminal pinta o fundo).
            _somar(stdscr, linha, col[primeira] - 1, " ", 1)
            if "tipo" in col["visiveis"]:
                _somar(stdscr, linha, col["tipo"] + deslocamento,
                       _encurtar(a.tipo, larg["tipo"] - deslocamento), cor)
            _somar(stdscr, linha, col["app"], _encurtar(a.app, larg["app"]), cor)
            _somar(stdscr, linha, col["mb"], _mb(a.mb, larg["mb"]).rjust(larg["mb"]), cor)
            _somar(stdscr, linha, col["cpu"], _encurtar(f"{a.cpu:4.0f}%", larg["cpu"]), cor)
            if "ocioso" in col["visiveis"]:
                if ha_ocioso:
                    valor = a.ocioso_txt
                elif ha_gordo:
                    pct = a.rss / total_ram * 100
                    valor = f"{pct:.0f}%" if pct >= 1 else ""
                else:
                    valor = ""
                _somar(stdscr, linha, col["ocioso"],
                       _encurtar(valor, larg["ocioso"]), cor)
            largura_alvo = col["larguras"]["alvo"]
            _somar(stdscr, linha, col["alvo"],
                   ("← " if escolhido else "") + a.titulo, 1 if escolhido else cor,
                   largura_alvo)

        # resumo logo abaixo da lista e, se sobrar espaço, o que nunca é tocado
        fim_lista = topo_tabela + min(len(ordem), visiveis)
        resumo = ""
        if not compacto:
            soma_mb = sum(a.mb for a in ordem)
            pesado = max(ordem, key=lambda a: a.mb, default=None)
            resumo = f"{len(ordem)} alvos · {_arred(soma_mb)} MB no total"
            if pesado is not None:
                resumo += f" · o maior é {pesado.app} ({_arred(pesado.mb)} MB)"
            if fim_lista + 1 < ybase:
                _somar(stdscr, fim_lista + 1, 1, resumo, 2, maxx - 2)

        sobra = 0 if compacto else ybase - (fim_lista + 3)
        if sobra >= 3:
            _somar(stdscr, fim_lista + 2, 1, "nunca são fechados", 2, maxx - 2)
            linha, coluna = fim_lista + 3, 1
            for nome in motor.cfg["protegidos"]:
                if coluna + len(nome) + 2 > maxx - 2:
                    linha, coluna = linha + 1, 1
                    if linha >= ybase - 1:
                        break
                _somar(stdscr, linha, coluna, nome, 3, maxx - coluna - 2)
                coluna += len(nome) + 2
            if sobra >= 6:
                dica = ("f liga o fechamento de verdade · m troca o modo · "
                        "enter age no alvo marcado · ? explica tudo")
                if linha + 2 < ybase:
                    _somar(stdscr, linha + 2, 1, dica, 2, maxx - 2)

        # rodapé fixo, de baixo para cima: a tabela nunca escreve por cima dele
        _somar(stdscr, ybase, 0, " " * maxx, 2)
        tarja = {"ok": 5, "cheio": 6, "critico": 6}[decisao.nivel]
        _somar(stdscr, ybase, 1, f" {decisao.nivel.upper()} ", tarja)
        _somar(stdscr, ybase, len(decisao.nivel) + 4,
               f"modo {decisao.modo} · "
               f"{'AGE' if decisao.executar else ('sugere' if decisao.alvo else 'espera')}"
               f" · {decisao.porque}", 3, maxx - len(decisao.nivel) - 5)
        _somar(stdscr, ybase + 1, 1,
               f"fechar: {'SIM' if motor.cfg['fechar_abas'] else 'não'}   "
               f"ordem: {motor.cfg['ordem']}   protegidos: {len(motor.cfg['protegidos'])}",
               2, maxx - 2)
        _somar(stdscr, ybase + 2, 1, estado["aviso"] or
               "q sai · enter fecha · f fecha de verdade · ? ajuda", 5 if estado["aviso"] else 2,
               maxx - 2)
        aviso_abas = ""
        if not ha_ocioso and nucleo._zen_rodando() and nucleo._perfis_encontrados():
            aviso_abas = ("o navegador está aberto e ainda não gravou a sessão · "
                          "sem abas para arquivar")
        if aviso_abas and not estado["aviso"] and maxy > 20:
            _somar(stdscr, ybase + 3, 1, aviso_abas, 5, maxx - 2)
        rodape = "tampa · vigia RAM/CPU · ? abre a ajuda"
        if maxy - 1 > ybase + 2:      # só quando sobra linha: nada de corte
            _somar(stdscr, maxy - 1, 1, rodape, 2, maxx - 2)
        stdscr.refresh()

    def laco(stdscr) -> int:
        import curses
        stdscr.keypad(True)
        try:
            curses.curs_set(0)
        except curses.error:
            pass
        stdscr.timeout(1200)      # redesenha a cada 1,2 s; -1 quando ninguém toca em nada
        _pares(curses)
        decisao = motor.rodada(aquecer=True)     # CPU real já na primeira tela
        proxima = time.time()
        while True:
            if time.time() >= proxima:
                if not estado["aviso"]:
                    decisao = motor.rodada()
                proxima = time.time() + max(1.0, motor.cfg["intervalo"])
            desenhar(stdscr, decisao)
            tecla = stdscr.getch()
            if tecla in (-1,):
                continue
            if tecla in (ord("q"), 27):
                return 0
            if tecla in (curses.KEY_DOWN, ord("j")):
                estado["selecao"] += 1
            elif tecla in (curses.KEY_UP, ord("k")):
                estado["selecao"] -= 1
            elif tecla == ord("f"):
                motor.cfg["fechar_abas"] = not motor.cfg["fechar_abas"]
                estado["aviso"] = ("fechar de verdade: " +
                                   ("SIM" if motor.cfg["fechar_abas"] else "não")) + " — s salva"
            elif tecla == ord("m"):
                i = nucleo.MODOS.index(motor.cfg["modo"])
                motor.cfg["modo"] = nucleo.MODOS[(i + 1) % len(nucleo.MODOS)]
                estado["aviso"] = f"modo {motor.cfg['modo']} — s salva"
            elif tecla == ord("o"):
                motor.cfg["ordem"] = "maior_consumo" if motor.cfg["ordem"] == "mais_antiga" else "mais_antiga"
                estado["aviso"] = f"ordem {motor.cfg['ordem']} — s salva"
            elif tecla == ord("s"):
                nucleo.salvar_config(motor.cfg, cfg_path)
                estado["aviso"] = "configuração salva"
            elif tecla == ord("r"):
                estado["aviso"] = ""
                decisao = motor.rodada()
            elif tecla == ord("?"):
                _ajuda(stdscr)
            elif tecla == ord("k"):
                ordem = nucleo.ordem_da_tela(motor.alvos,
                                             {"_escolhido": decisao.alvo})
                if ordem and 0 <= estado["selecao"] < len(ordem):
                    alvo = ordem[estado["selecao"]]
                    if alvo.tipo == "app" and alvo.pid:
                        if _confirma(stdscr, f"encerrar {alvo.app} ({alvo.mb:.0f} MB)?"):
                            ok, detalhe = executar(
                                Decisao("manual", "MANUAL", alvo, True, "escolhido à mão", decisao.pressao))
                            estado["aviso"] = detalhe
                    elif alvo.tipo == "aba":
                        if _confirma(stdscr, f"arquivar a aba “{alvo.titulo[:30]}”?"):
                            ok, detalhe = executar(
                                Decisao("manual", "MANUAL", alvo, True, "escolhido à mão", decisao.pressao))
                            estado["aviso"] = detalhe
                    else:
                        estado["aviso"] = "esse aqui não se toca: é o processo principal"

    try:
        return curses.wrapper(laco)
    except KeyboardInterrupt:
        return 0


# ---------------------------------------------------------------- instalação

UNIDADE = """[Unit]
Description=TAMPA — vigia pressão de RAM/CPU e arquiva o que você esqueceu
Documentation=file://{doc}
After=graphical-session.target

[Service]
Type=simple
ExecStart={exec} --vigiar --agressivo
Restart=on-failure
RestartSec=10
Nice=5
IOSchedulingClass=idle

[Install]
WantedBy=default.target
"""

DESKTOP = """[Desktop Entry]
Type=Application
Name=TAMPA
Comment=Vigia a memória e fecha o que você esqueceu
Exec={exec}
Icon={icone}
Terminal=true
Categories=System;Monitor;Utility;
Keywords=memoria;ram;cpu;abas;monitor;
"""


def _executavel() -> str:
    alvo = os.environ.get("APPIMAGE") or shutil.which("tampa") or sys.argv[0]
    return str(Path(alvo).resolve())


def plano_instalacao(cfg: dict) -> dict:
    """O que será escrito, sem escrever nada."""
    exe = _executavel()
    base = Path.home()
    return {
        "config": str(base / ".config/tampa/config.json"),
        "unidade": str(base / ".config/systemd/user/tampa.service"),
        "desktop": str(base / ".local/share/applications/tampa.desktop"),
        "icone": str(base / ".local/share/icons/hicolor/256x256/apps/tampa.png"),
        "exec": exe,
        "comandos": [
            "systemctl --user daemon-reload",
            "systemctl --user enable --now tampa.service",
        ],
        "config_final": cfg,
    }


def aplicar(config_path: Path | None = None, simular: bool = False,
           simular_systemctl: bool = False, silencioso: bool = False) -> int:
    cfg = nucleo.carregar_config(config_path)
    plano = plano_instalacao(cfg)
    if simular:
        print(json.dumps(plano, ensure_ascii=False, indent=2))
        return 0

    nucleo.salvar_config(cfg, config_path)
    Path(plano["unidade"]).parent.mkdir(parents=True, exist_ok=True)
    Path(plano["unidade"]).write_text(
        UNIDADE.format(doc=Path.home() / ".config/tampa/config.json", **{"exec": plano["exec"]}),
        "utf-8")
    Path(plano["desktop"]).parent.mkdir(parents=True, exist_ok=True)
    Path(plano["desktop"]).write_text(
        DESKTOP.format(exec=plano["exec"], icone=plano["icone"]), "utf-8")

    icone_origem = Path(__file__).with_name("assets") / "tampa.png"
    if icone_origem.exists():
        destino = Path(plano["icone"])
        destino.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(icone_origem, destino)

    resultados = []
    for cmd in plano["comandos"]:
        partes = cmd.split()
        if simular_systemctl:
            resultados.append(f"[simulado] {cmd}")
            continue
        try:
            r = subprocess.run(partes, capture_output=True, text=True, timeout=20)
            resultados.append(f"{cmd} → rc={r.returncode}"
                              + (f" {r.stderr.strip()[:120]}" if r.returncode else ""))
        except (OSError, subprocess.SubprocessError) as e:
            resultados.append(f"{cmd} → falhou: {e}")

    if not silencioso:
        print(f"TAMPA aplicado em {Path.home()}")
        print(f"  unidade   {plano['unidade']}")
        print(f"  desktop   {plano['desktop']}")
        print(f"  config    {plano['config']}")
        for r in resultados:
            print(f"  {r}")
        print("\n  ver o que ele faria, sem fechar nada:  tampa --vigiar --simular --uma-vez")
        print("  abrir o painel:                        tampa")
    return 0


def remover(simular: bool = False, silencioso: bool = False) -> int:
    alvos = [Path.home() / ".config/systemd/user/tampa.service",
             Path.home() / ".local/share/applications/tampa.desktop"]
    if not simular:
        subprocess.run(["systemctl", "--user", "disable", "--now", "tampa.service"],
                       capture_output=True, timeout=20)
        for a in alvos:
            a.unlink(missing_ok=True)
        subprocess.run(["systemctl", "--user", "daemon-reload"], capture_output=True, timeout=20)
    if not silencioso:
        print(("[simulado] " if simular else "") + "TAMPA removido do autostart; "
              "configuração e histórico ficaram em ~/.config/tampa e ~/.local/state/tampa")
    return 0


# ---------------------------------------------------------------------- CLI

def vigiar(cfg: dict, simular: bool, uma_vez: bool, json_saida: bool,
           forcar: str | None = None) -> int:
    motor = Motor(cfg, simular=simular, forcar=forcar)
    if uma_vez:
        decisao = motor.rodada(aquecer=True)
        print(relatorio_json(motor, decisao) if json_saida else relatorio_texto(motor, decisao))
        return 0
    # laço de serviço: sai sozinho em erro repetido de leitura
    falhas = 0
    motor_ultimo = 0.0
    while True:
        try:
            decisao = motor.rodada()
            falhas = 0
            if decisao.executar or time.time() - motor_ultimo > 15:
                print(relatorio_texto(motor, decisao), flush=True)
                motor_ultimo = time.time()
        except Exception as e:      # o serviço nunca deve morrer por um /proc esquisito
            falhas += 1
            print(f"[tampa] erro na leitura ({falhas}): {e}", file=sys.stderr, flush=True)
            if falhas > 30:
                return 2
        time.sleep(max(0.5, cfg["intervalo"]))


def _aplicar_opcoes(cfg: dict, args) -> dict:
    """Opções de linha de comando vencem o pedido (e vencem a config salva)."""
    if getattr(args, "modo", None):
        cfg["modo"] = args.modo
    if getattr(args, "ordem", None):
        cfg["ordem"] = args.ordem
    if getattr(args, "ocioso", None):
        cfg["ocioso"] = args.ocioso * 60
    if getattr(args, "limite_ram", None):
        cfg["ram"] = max(0.1, min(0.99, args.limite_ram / 100))
    if getattr(args, "limite_cpu", None):
        cfg["cpu"] = max(0.1, min(0.99, args.limite_cpu / 100))
    if getattr(args, "agressivo", False):
        cfg["modo"], cfg["fechar_abas"] = "FECHAR_ABAS", True
    if getattr(args, "fechar", False):
        cfg["fechar_abas"] = True
    return cfg


def _pelo_pedido(texto: str) -> int:
    """TAMPA "descrição em português": mostra o que entendeu e entrega o script.

    Nada é aplicado aqui. A aplicação é um segundo passo explícito
    (`--aplicar`), e a recusa é a mesma de sempre: sem terminal não há painel.
    """
    receita = pedido.interpretar(texto)

    print("TAMPA · entendi assim:")
    print(f'  pedido:  "{receita.texto or "(vazio)"}"')
    for linha in receita.explicacao:
        print(f"  · {linha}")
    for aviso in receita.incerto:
        print(f"  ! {aviso}")
    print()
    print(f"  modo {receita.cfg['modo']} · RAM {receita.cfg['ram'] * 100:.0f}%"
          f" · CPU {receita.cfg['cpu'] * 100:.0f}%"
          f" · ocioso {receita.cfg['ocioso'] // 60} min"
          f" · fecha de verdade: {'sim' if receita.cfg['fechar_abas'] else 'não'}")
    print()
    print("script gerado (nada foi aplicado):")
    print()
    print(pedido.gerar_script(receita, pedido._executavel()))
    print("para aplicar:            tampa --aplicar")
    print("para só salvar o script: tampa --gerar-script ~/tampa.sh")
    return 0


def _aplicar_receita(receita, simular: bool = False) -> int:
    plano = pedido.aplicar(receita, simular=simular)
    if simular:
        print("TAMPA · vou fazer isto (nada foi escrito):")
        for chave in ("config", "unidade", "atalho"):
            if plano.get(chave):
                print(f"  {chave:8} {plano[chave]}")
        print()
        print(plano["script"])
        return 0
    print(f"TAMPA aplicado em {Path.home()}")
    print(f"  config    {plano['config']}")
    print(f"  unidade   {plano['unidade']}")
    if plano.get("atalho"):
        print(f"  autostart {plano['atalho']}")
    for linha in plano.get("resultados", []):
        print(f"  {linha}")
    print()
    print("  ver a decisão agora:  tampa --vigiar --uma-vez --simular")
    print("  abrir o painel:       tampa")
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(
        prog="tampa",
        description="Vigia RAM/CPU e arquiva/fecha o que você esqueceu aberto.",
        epilog="Sem argumento abre o painel. --aplicar instala como serviço de usuário.")
    ap.add_argument("--config", type=Path, default=None, help="arquivo de configuração alternativo")
    ap.add_argument("--uma-vez", action="store_true", help="uma leitura, imprime e sai")
    ap.add_argument("--json", action="store_true", help="saída em JSON (com --uma-vez)")
    ap.add_argument("--vigiar", action="store_true", help="laço contínuo (modo serviço)")
    ap.add_argument("--simular", action="store_true", help="não fecha, não escreve, não sinaliza")
    ap.add_argument("--fechar", action="store_true", help="fecha de verdade")
    ap.add_argument("--modo", choices=nucleo.MODOS, help="FECHAR_ABAS | GERENCIAR | AVISAR")
    ap.add_argument("--ordem", choices=nucleo.ORDENS, help="quem cai primeiro")
    ap.add_argument("--ocioso", type=int, metavar="MIN", help="minutos para contar como esquecida")
    ap.add_argument("--limite-ram", type=float, metavar="PCT", help="ex.: 78")
    ap.add_argument("--limite-cpu", type=float, metavar="PCT", help="ex.: 70")
    ap.add_argument("--aplicar", action="store_true", help="escreve config, serviço e atalho, e ativa")
    ap.add_argument("--remover", action="store_true", help="remove serviço e atalho")
    ap.add_argument("--agressivo", action="store_true", help="atalho: modo FECHAR_ABAS + fechar de verdade")
    ap.add_argument("--teste-pressao", choices=("cheio", "critico"),
                    help="finge pressão só para ver a decisão (use com --simular)")
    ap.add_argument("pedido", nargs="*", metavar="PEDIDO",
                    help="descreva em português o que você quer (ex.: \"fecha as abas "
                         "esquecidas quando a memória passar de 80%%\")")
    ap.add_argument("--gerar-script", nargs="?", const="-", metavar="ARQUIVO",
                    help="só gera o script, sem aplicar (padrão: imprime na tela)")
    ap.add_argument("--versao", action="version", version="TAMPA 1.1")
    args = ap.parse_args(argv)

    if args.pedido or args.gerar_script is not None:
        receita = pedido.interpretar(" ".join(args.pedido))
        _aplicar_opcoes(receita.cfg, args)
        if args.gerar_script is not None:
            if args.gerar_script == "-":
                print(pedido.gerar_script(receita, pedido._executavel()))
            else:
                destino = pedido.salvar_script(
                    receita, Path(args.gerar_script).expanduser())
                print(f"script salvo em {destino}")
                print(f"  confira: bash {destino} --conferir")
                print(f"  aplique: bash {destino}")
            return 0
        if args.json:
            print(json.dumps(receita.resumo(), ensure_ascii=False, indent=2))
            return 0
        if args.aplicar or args.simular:
            return _aplicar_receita(receita, simular=args.simular)
        return _pelo_pedido(" ".join(args.pedido))

    cfg = _aplicar_opcoes(nucleo.carregar_config(args.config), args)

    if args.remover:
        return remover(simular=args.simular)
    if args.aplicar:
        return _aplicar_receita(pedido.interpretar("", base=cfg))
    if args.uma_vez or args.vigiar:
        return vigiar(cfg, args.simular or bool(args.teste_pressao),
                      args.uma_vez or not args.vigiar, args.json, args.teste_pressao)
    if not _tty():
        return vigiar(cfg, True, True, args.json)
    return dashboard(args.config)


if __name__ == "__main__":
    raise SystemExit(main())
