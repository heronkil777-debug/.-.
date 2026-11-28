"""núcleo do TAMPA: mede pressão, escolhe a vítima, age.

Sem dependência de nada fora da biblioteca padrão do Python 3.11+.
Todas as leituras são de /proc (só o que o próprio usuário pode ler).
O modo `--simular` impede qualquer escrita em disco e qualquer sinal.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import signal
import struct
import subprocess
import time
import zlib
from dataclasses import dataclass, field, asdict
from pathlib import Path

# ---------------------------------------------------------------- configuração

PADRAO = {
    "ram": 0.78,       # fração de RAM usada que conta como "cheio"
    "cpu": 0.70,       # fração de CPU usada que conta como "cheio"
    "ram_critica": 0.90,
    "cpu_critica": 0.90,
    "ocioso": 900,     # s de inatividade para a aba contar como esquecida
    "min_mb": 150,     # abaixo disso não vale a pena fechar
    "cooldown": 45,    # s entre duas ações
    "intervalo": 2.0,  # s entre leituras
    "modo": "FECHAR_ABAS",
    "ordem": "mais_antiga",   # mais_antiga | maior_consumo
    "fechar_abas": False,     # fechar de verdade (senão só sugere)
    # nomes de processo que nunca são candidatos a fechar. O TAMPA vivo também
    # é protegido por heurística (ver _e_o_proprio_tampa), porque ele aparece
    # como "python3" — e bloquear todo "python3" esconderia o que o usuário roda.
    # peças de encanamento do sistema: nunca são "o app que você esqueceu".
    # Fechar o dbus-broker derruba metade da sessão silenciosamente, e o
    # xdg-desktop-portal nem tem janela. Se um dia faltar memória, o problema
    # está nos apps que usam essas peças, não nelas.
    "infra": [
        "dbus-broker", "dbus-daemon", "dbus-broker-launch", "xdg-dbus-proxy",
        "xdg-desktop-portal", "xdg-desktop-por", "flatpak-portal",
        "flatpak-session", "flatpak", "bwrap", "pipewire", "pipewire-pulse",
        "wireplumber", "gvfsd", "gvfs-udisks2-volume-monitor", "dconf-service",
        "at-spi2-registryd", "tracker-miner-fs", "power-profiles-daemon",
        "xdg-permission-store", "xdg-document-portal", "xdg-desktop-portal-gnome",
        "xdg-desktop-portal-hyprland", "xdg-desktop-portal-kde", "xdg-desktop-portal-wlr",
        "xdg-desktop-portal-gtk", "xdg-open", "dms", "qs",
    ],
    # só quem derruba a sessão inteira se cair. Gerenciador de arquivos,
    # portal, sshd e afins o usuário pode querer fechar: não entram aqui.
    "protegidos": [
        "systemd", "dbus-daemon", "Xorg", "Xwayland", "kwin_wayland",
        "kwin_x11", "gnome-shell", "plasmashell", "pipewire", "wireplumber",
        "tampa",
    ],
}

MODOS = ("FECHAR_ABAS", "GERENCIAR", "AVISAR")
ORDENS = ("mais_antiga", "maior_consumo")

DIR_ESTADO = Path(os.environ.get("TAMPA_STATE", Path.home() / ".local/state/tampa"))


def carregar_config(caminho: Path | None = None) -> dict:
    cfg = dict(PADRAO)
    caminho = caminho or Path.home() / ".config/tampa/config.json"
    try:
        cfg.update(json.loads(Path(caminho).read_text("utf-8")))
    except (OSError, ValueError):
        pass
    return cfg


def salvar_config(cfg: dict, caminho: Path | None = None) -> None:
    caminho = Path(caminho or Path.home() / ".config/tampa/config.json")
    caminho.parent.mkdir(parents=True, exist_ok=True)
    limpo = {k: cfg[k] for k in PADRAO if k in cfg}
    caminho.write_text(json.dumps(limpo, indent=2, ensure_ascii=False) + "\n", "utf-8")


# --------------------------------------------------------------------- /proc

def _ler(p: str | Path) -> str:
    try:
        return Path(p).read_text("utf-8", errors="replace")
    except OSError:
        return ""


def _nproc() -> int:
    return os.cpu_count() or 1


@dataclass
class Pressao:
    ram: float = 0.0            # 0..1
    ram_usada: int = 0          # bytes
    ram_total: int = 0
    swap: float = 0.0
    cpu: float = 0.0            # 0..1
    carga: float = 0.0
    nproc: int = 1

    @property
    def ram_mb(self) -> int:
        return self.ram_usada // (1024 * 1024)

    @property
    def total_mb(self) -> int:
        return self.ram_total // (1024 * 1024)

    def resumo(self) -> str:
        return (f"RAM {self.ram * 100:4.0f}% ({self.ram_mb}/{self.total_mb} MB) · "
                f"CPU {self.cpu * 100:4.0f}% · carga {self.carga:.2f} · swap {self.swap * 100:3.0f}%")


def ler_memoria() -> tuple[float, int, int, float]:
    """Devolve (fração usada, usada em bytes, total em bytes, fração de swap)."""
    texto = _ler("/proc/meminfo")
    if not texto:
        return 0.0, 0, 0, 0.0
    campos = {}
    for linha in texto.splitlines():
        if ":" in linha:
            chave, resto = linha.split(":", 1)
            campos[chave] = resto.split()
    def kb(k):
        return int(campos.get(k, ["0"])[0]) * 1024
    total = kb("MemTotal")
    disp = kb("MemAvailable") or (kb("MemFree") + kb("Buffers") + kb("Cached"))
    usada = max(0, total - disp)
    swap_total = kb("SwapTotal")
    swap_livre = kb("SwapFree")
    swap = 0.0 if swap_total == 0 else (swap_total - swap_livre) / swap_total
    return (usada / total if total else 0.0), usada, total, swap


class AmostradorCPU:
    """CPU total e por processo a partir do delta de /proc/stat e /proc/<pid>/stat."""

    def __init__(self) -> None:
        self._anterior: dict[str, tuple[int, int]] = {}
        self._t = 0.0

    @staticmethod
    def _ler_stat_total() -> tuple[int, int]:
        linha = _ler("/proc/stat").splitlines()[0].split()
        vals = [int(v) for v in linha[1:]]
        ocioso = vals[3] + (vals[4] if len(vals) > 4 else 0)
        return sum(vals), ocioso

    def total(self) -> float:
        agora = self._ler_stat_total()
        antes = self._anterior.get("cpu")
        self._anterior["cpu"] = agora
        if not antes:
            return 0.0
        dt = agora[0] - antes[0]
        di = agora[1] - antes[1]
        return 0.0 if dt <= 0 else max(0.0, min(1.0, (dt - di) / dt))

    def processo(self, pid: int, chave: str) -> float:
        """CPU% do processo na janela desde a última leitura.

        Devolve 0 na primeira vez que vê o processo: sem duas amostras não há
        como saber, e chutar 1000% (o que o código antigo fazia) enche a tela
        de mentira.
        """
        stat = _ler(f"/proc/{pid}/stat")
        if not stat:
            return 0.0
        # o campo comm pode ter espaços e parênteses
        fecha = stat.rfind(")")
        campos = stat[fecha + 2:].split()
        try:
            utime, stime = int(campos[11]), int(campos[12])
        except (IndexError, ValueError):
            return 0.0
        tiques = utime + stime
        agora_mono = time.monotonic()
        antes = self._anterior.get(chave)
        self._anterior[chave] = (tiques, agora_mono)
        if antes is None:
            return 0.0
        delta_tiques = max(0, tiques - antes[0])
        delta_seg = max(1e-3, agora_mono - antes[1])
        hertz = os.sysconf("SC_CLK_TCK")
        return delta_tiques / (hertz * delta_seg) * 100.0

    def marcar(self) -> None:
        self._t = time.monotonic()
        # nada de limpar _anterior aqui: as chaves já carregam o instante de
        # início do processo, então pid reciclado não confunde a conta — e
        # limpar a cada varredura zerava todas as diferenças

    def aquecer(self, procs: "list[Processo]") -> None:
        """Registra a primeira amostra de todo mundo e espera o intervalo pedido.

        Serve para o `--uma-vez` (e o painel ao abrir) mostrar CPU real em vez
        de zeros. Nunca passa de 1 s: o painel não pode parecer travado.
        """
        for p in procs:
            self.processo(p.pid, _chave_cpu(p))
        time.sleep(0.4)


_SMP = AmostradorCPU()


def _chave_cpu(p: Processo) -> str:
    """Identidade do processo para o histórico de CPU (pid + instante de início),
    para um pid reciclado não herdar a contagem do processo anterior."""
    return f"{p.pid}:{int(round(p.inicio * os.sysconf('SC_CLK_TCK')))}"


def medir_pressao() -> Pressao:
    ram, usada, total, swap = ler_memoria()
    try:
        carga = os.getloadavg()[0]
    except OSError:
        carga = 0.0
    return Pressao(ram=ram, ram_usada=usada, ram_total=total, swap=swap,
                   cpu=_SMP.total(), carga=carga, nproc=_nproc())


# ----------------------------------------------------------------- processos

@dataclass
class Processo:
    pid: int
    ppid: int
    nome: str
    cmdline: str
    rss: int
    cpu: float
    usuario: str
    cgroup: str
    tipo: str = "app"       # app | renderer | firefox-conteudo | navegador
    app: str = ""
    inicio: float = 0.0     # timestamp de boot do processo (epoch)

    @property
    def mb(self) -> float:
        return self.rss / (1024 * 1024)


def _cmdline(pid: int) -> str:
    bruto = _ler(f"/proc/{pid}/cmdline")
    return bruto.replace("\0", " ").strip()


def _usuario(pid: int) -> str:
    try:
        return Path(f"/proc/{pid}").owner()
    except (OSError, KeyError):
        return "?"


def _cgroup(pid: int) -> str:
    return _ler(f"/proc/{pid}/cgroup").strip().splitlines()[-1] if _ler(f"/proc/{pid}/cgroup") else ""


def _rss(pid: int) -> int:
    for arquivo, chave in (("status", "VmRSS:"), ("statm", None)):
        texto = _ler(f"/proc/{pid}/{arquivo}")
        if not texto:
            continue
        if chave:
            for linha in texto.splitlines():
                if linha.startswith(chave):
                    try:
                        return int(linha.split()[1]) * 1024
                    except (IndexError, ValueError):
                        break
        else:
            try:
                return int(texto.split()[1]) * os.sysconf("SC_PAGE_SIZE")
            except (IndexError, ValueError):
                pass
    return 0


def _classificar(proc: Processo) -> None:
    cmd = proc.cmdline
    if "--type=renderer" in cmd:
        proc.tipo = "renderer"
        proc.app = "Chromium/Electron" if proc.nome not in ("chromium", "chrome") else "Chromium"
        m = re.search(r"--application-name=([\w .-]+)", cmd)
        if m:
            proc.app = m.group(1)
    elif any(n in proc.nome.lower() for n in
             ("firefox", "zen", "librewolf", "waterfox", "mullvad")):
        # o processo-filho de qualquer Firefox moderno (e do Zen) se chama
        # "Isolated Web Content"/"WebExtensions"; quem sabe o dono é a árvore
        if "-contentproc" in cmd or "Isolated Web Content" in cmd or "Web Content" in cmd:
            proc.tipo = "firefox-conteudo"
        else:
            proc.tipo = "navegador"
        proc.app = _navegador_do_nome(proc.nome.lower()) or "Firefox"
    elif any(n in proc.nome.lower() for n in ("chromium", "chrome", "brave", "vivaldi")):
        proc.tipo = "navegador"
        proc.app = "Chromium"
    else:
        proc.tipo = "app"
        proc.app = _limpar_nome(_programa(cmd, proc.nome))


# navegadores cujos processos-filho aparecem como "Isolated Web Content" e
# companhia: sem o mapa da árvore, o nome do filho não diz de quem é
NAVEGADORES = {
    "zen": "Zen", "zen-bin": "Zen", "firefox": "Firefox", "librewolf": "LibreWolf",
    "chromium": "Chromium", "chrome": "Chrome", "google-chrome": "Chrome",
    "brave": "Brave", "vivaldi": "Vivaldi", "opera": "Opera",
}


def _navegador_do_nome(nome: str) -> str:
    for chave, marca in NAVEGADORES.items():
        if chave in nome:
            return marca
    return ""


def _e_o_proprio_tampa(p: Processo) -> bool:
    """O TAMPA roda como `python3 -m tampa`; não pode se matar.

    Também protege o shell que o lançou (e o `sh -c` do .desktop): são a
    árvore do próprio TAMPA, não um app esquecido do usuário.
    """
    if "tampa" in p.cmdline or p.pid in (os.getpid(), os.getppid()):
        return True
    try:
        stat = _ler(f"/proc/{p.pid}/stat")
        if stat:
            campos = stat[stat.rfind(")") + 2:].split()
            return int(campos[1]) == os.getpid()      # filho direto do TAMPA
    except (OSError, IndexError, ValueError):
        pass
    return False


_INTERPRETADORES = {"python", "python3", "node", "electron", "deno", "ruby",
                    "perl", "java", "bash", "sh", "dash", "zsh", "fish", "env"}
_LIXO_ARG = re.compile(r"\.(so|pyc|pyd|dll|dylib)$", re.I)
_NOMES_DE_ENTRADA = {"main.js", "index.js", "cli.js", "main.py", "__main__.py",
                     "run.py", "app.py", "start.py", "gui.py"}
# sufixos que são tipo de arquivo, não nome de programa
_SUFIXOS_TECNICOS = (".js", ".mjs", ".cjs", ".ts", ".py", ".sh", ".rb", ".pl",
                     ".png", ".jpg", ".svg", ".desktop", ".conf", ".asar")


def _tirar_numero(nome: str) -> str:
    """`node-MainThread` e `glycin-image-rs8` são nomes de thread em /proc, não
    de programa: o número no fim é enfeite do cmdline."""
    return re.sub(r"-?\d+$", "", nome) or nome


_GENERICOS = {"env", "sh", "bash", "dash", "zsh", "python", "python3", "python3.11",
              "perl", "ruby", "node", "java", "wine", "wine64", "sleep"}


def _programa(cmdline: str, nome: str) -> str:
    """O programa que o usuário reconhece: `simpmusic`, `imhex`, `qs`.

    O nome em /proc mente (vira "python3", "node-MainThread", "2157"), então a
    resposta vem da linha de comando: o primeiro argumento que não é
    interpretador, opção nem biblioteca.
    """
    partes = [x for x in (cmdline or "").split() if x]
    if not partes:
        return _tirar_numero(nome)
    base = os.path.basename(partes[0]).split(":")[0]
    if base.lower() in ("node", "nodejs") and len(partes) > 1:
        # node /usr/lib/gnome-shell/daemon.js -> gnome-shell
        caminho = partes[1].rstrip("/")
        arquivo = os.path.basename(caminho)
        pai = os.path.basename(os.path.dirname(caminho))
        tecnicas = ("", "lib", "lib64", "bin", "share", "app", "resources",
                    "dist", "build", "src", "usr")
        if pai and pai.lower() not in tecnicas:
            return _tirar_numero(pai)
        if any(arquivo.lower().endswith(sufixo) for sufixo in _SUFIXOS_TECNICOS):
            return _tirar_numero(os.path.splitext(arquivo)[0])
        return _tirar_numero(pai or base)
    if base.lower() not in _INTERPRETADORES:
        return _tirar_numero(base)
    # `python3 -m pacote` é o jeito mais comum de um serviço rodar
    if len(partes) >= 3 and partes[1] == "-m":
        return _tirar_numero(partes[2])          # -m http.server vira http.server
    for arg in partes[1:]:
        if arg.startswith("-") or _LIXO_ARG.search(arg):
            continue
        if arg.lower() in _INTERPRETADORES:
            continue                      # `bash -c bash ...`: o nome útil vem depois
        caminho = arg.rstrip("/")
        limpo = os.path.basename(caminho)
        pai = os.path.basename(os.path.dirname(caminho))
        if limpo.lower() in _NOMES_DE_ENTRADA and pai:
            limpo = pai                       # .../imhex/app/main.js -> imhex
        elif limpo.lower() in _NOMES_DE_ENTRADA and pai:
            limpo = pai
        elif pai and pai.lower() in ("app", "application", "resources") and len(partes) > 1:
            # .../imhex/app/main.js: o nome do programa está um nível acima
            avo = os.path.basename(os.path.dirname(os.path.dirname(caminho)))
            if avo:
                limpo = avo
        return _tirar_numero(os.path.splitext(limpo)[0] or limpo)
    return _tirar_numero(nome)


def _limpar_nome(nome: str) -> str:
    """`daemon.js` é daemon; `Roxinhoss.png` não é processo, é arquivo aberto."""
    base = os.path.basename(nome or "")
    baixo = base.lower()
    for sufixo in _SUFIXOS_TECNICOS:
        if baixo.endswith(sufixo) and len(base) > len(sufixo):
            return base[: -len(sufixo)]
    return base


def _alvo_do_bwrap(cmdline: str) -> str:
    """`bwrap --args 76 -- gearlever` roda o gearlever: o nome é o de depois do `--`."""
    partes = (cmdline or "").split()
    if "--" in partes:
        resto = partes[partes.index("--") + 1:]
        resto = [x for x in resto if not x.startswith("-")]
        if resto:
            return os.path.basename(resto[0])
    return ""


def _o_que_e(p: Processo) -> str:
    """Uma linha que explica o processo, mesmo sem janela.

    "python3" e "node" sozinhos não dizem nada: o que interessa é o script, o
    módulo ou o caminho que está rodando.
    """
    partes = (p.cmdline or "").split()
    if not partes:
        return p.nome
    if len(partes) >= 3 and partes[1] == "-m":
        return f"{os.path.basename(partes[0])} -m {partes[2]}"
    interessantes = [x for x in partes[1:] if not x.startswith("-")]
    if not interessantes:
        return p.nome
    primeiro = interessantes[0]
    if primeiro.startswith("/"):
        return os.path.basename(primeiro)
    return _varrer(partes[1:])


def _varrer(partes: list[str]) -> str:
    """Junta os primeiros argumentos que dizem algo, sem encher a coluna."""
    saida: list[str] = []
    for pedaco in partes[:4]:
        if pedaco.startswith("-"):
            continue
        saida.append(pedaco)
        if sum(len(x) for x in saida) > 34:
            break
    return " ".join(saida) or partes[0]


def _navegador_do_cmdline(cmd: str) -> str:
    """Descobre o navegador pela linha de comando (o nome do processo mente).

    Os filhos do Zen aparecem como "Isolated Web Content", mas a cmdline é
    /opt/zen/zen-bin -contentproc ...
    """
    for pedaco in (cmd or "").split():
        base = os.path.basename(pedaco).lower()
        if base in NAVEGADORES:
            return NAVEGADORES[base]
    return ""


def _navegador_da_arvore(procs: list[Processo]) -> dict[int, str]:
    """pid -> navegador dono, subindo a árvore de pais.

    O ppid 1 é o init: TODO processo órfão aponta para ele, inclusive o próprio
    navegador. Antes, subir até o init fazia o primeiro navegador da lista
    "adotar" todos os órfãos do sistema (o mango virava filho do Zen).
    """
    por_pid = {p.pid: p for p in procs}
    donos: dict[int, str] = {}
    for p in procs:
        atual, vistos = p, set()
        while atual and atual.pid not in vistos:
            vistos.add(atual.pid)
            marca = _navegador_do_cmdline(atual.cmdline) or _navegador_do_nome(
                (atual.nome or "").lower())
            if marca:
                donos[p.pid] = marca
                break
            if atual.ppid <= 1:
                break                     # chegou no init: aqui a árvore acaba
            atual = por_pid.get(atual.ppid)
    return donos


def listar_processos(somente_meus: bool = True) -> list[Processo]:
    eu = str(os.getuid())
    saida: list[Processo] = []
    _SMP.marcar()
    for entrada in os.listdir("/proc"):
        if not entrada.isdigit():
            continue
        pid = int(entrada)
        stat = _ler(f"/proc/{pid}/stat")
        if not stat or ")" not in stat:
            continue
        nome = stat[stat.find("(") + 1:stat.rfind(")")]
        resto = stat[stat.rfind(")") + 2:].split()
        try:
            ppid = int(resto[1])
            inicio_ticks = int(resto[19])
        except (IndexError, ValueError):
            continue
        if somente_meus:
            st = _ler(f"/proc/{pid}/status")
            if "Uid:" in st and st.split("Uid:")[1].split()[0] != eu:
                continue
        cmdline = _cmdline(pid)
        if len(nome) >= 15 and cmdline:
            # o comm de /proc é cortado em 15 letras ("xdg-desktop-por" e
            # "xdg-desktop-portal" viravam dois apps): o argv tem o nome inteiro
            nome = os.path.basename(cmdline.split()[0]).split(":")[0] or nome
        proc = Processo(pid=pid, ppid=ppid, nome=nome, cmdline=cmdline,
                        rss=_rss(pid), cpu=0.0, usuario=_usuario(pid), cgroup=_cgroup(pid),
                        inicio=float(inicio_ticks) / os.sysconf("SC_CLK_TCK"))
        if proc.rss <= 0:
            continue
        proc.cpu = _SMP.processo(pid, f"{pid}:{inicio_ticks}")   # mesma chave de _chave_cpu
        _classificar(proc)
        saida.append(proc)
    return saida


# -------------------------------------------------------------------- janelas

def _exec(cmd: list[str], timeout: float = 2.0) -> str:
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, check=False)
        return r.stdout
    except (OSError, subprocess.SubprocessError):
        return ""


def janelas() -> dict[int, str]:
    """pid -> título da janela. wmctrl, depois xdotool, depois hyprctl. Sem eles, vazio."""
    titulos: dict[int, str] = {}
    if shutil.which("wmctrl"):
        for linha in _exec(["wmctrl", "-lp"]).splitlines():
            partes = linha.split(None, 4)
            if len(partes) >= 5 and partes[2].isdigit():
                titulos[int(partes[2])] = partes[4]
    if not titulos and shutil.which("xdotool"):
        for wid in _exec(["xdotool", "search", "--onlyvisible", "--name", "."]).split():
            pid = _exec(["xdotool", "getwindowpid", wid]).strip()
            nome = _exec(["xdotool", "getwindowname", wid]).strip()
            if pid.isdigit():
                titulos.setdefault(int(pid), nome)
    if not titulos and shutil.which("hyprctl"):
        try:
            dados = json.loads(_exec(["hyprctl", "clients", "-j"]) or "[]")
            for c in dados:
                if c.get("pid"):
                    titulos[int(c["pid"])] = c.get("title", "")
        except ValueError:
            pass
    return titulos


# ------------------------------------------------------- abas do Firefox

_URLS_IGNORADAS = ("about:newtab", "about:blank", "about:home", "about:welcome",
                   "about:sessionrestore", "about:privatebrowsing")


MAGIC_MOZLZ4 = b"mozLz40\x00"


def _lz4_bloco(origem: bytes, tamanho: int) -> bytes:
    """Descomprime um bloco LZ4 (formato cru, sem frame)."""
    saida = bytearray()
    i = 0
    n = len(origem)
    while i < n:
        token = origem[i]
        i += 1
        literais = token >> 4
        if literais == 15:
            while True:
                extra = origem[i]
                i += 1
                literais += extra
                if extra != 255:
                    break
        saida.extend(origem[i:i + literais])
        i += literais
        if i >= n:
            break
        deslocamento = origem[i] | (origem[i + 1] << 8)
        i += 2
        if deslocamento == 0:
            break
        # o campo extra de comprimento só existe a partir de 15; casamento de
        # 4 bytes (token 0) não tem byte extra nenhum
        casamento = (token & 0x0F) + 4
        if (token & 0x0F) == 15:
            while True:
                extra = origem[i]
                i += 1
                casamento += extra
                if extra != 255:
                    break
        pos = len(saida) - deslocamento
        if pos < 0:
            break
        for k in range(casamento):
            saida.append(saida[pos + k])
    return bytes(saida)


def _descomprimir(dados: bytes) -> bytes | None:
    """Descomprime o sessionstore do Firefox/Zen (mozlz4), com plano B em zlib.

    Devolve None quando o arquivo não é reconhecível — nunca um b'' calado,
    que faria o painel dizer "0 abas" sem motivo.
    """
    if dados[:8] == MAGIC_MOZLZ4:
        if len(dados) < 12:
            return None
        tamanho = struct.unpack("<I", dados[8:12])[0]
        if tamanho > 512 * 1024 * 1024:      # tamanho absurdo = arquivo quebrado
            return None
        try:
            saida = _lz4_bloco(dados[12:], tamanho)
        except (IndexError, ValueError):
            return None
        return saida if len(saida) == tamanho else None
    try:                      # alguns builds gravam gzip/zlib puro (às vezes
        return zlib.decompress(dados)          # atrás do cabeçalho "mozLz4")
    except zlib.error:
        pass
    if dados[:4] == b"mozL":
        try:
            return zlib.decompress(dados[8:])
        except zlib.error:
            return None
    try:
        json.loads(dados)     # e outros gravam JSON cru
        return dados
    except (ValueError, UnicodeDecodeError):
        return None


_PASTAS_NAVEGADOR = (
    (".zen", "Zen"), (".librewolf", "LibreWolf"), (".waterfox", "Waterfox"),
    (".mozilla", "Firefox"), ("zen", "Zen"), ("firefox", "Firefox"),
)


def _navegador_do_perfil(perfil: Path) -> str:
    texto = str(perfil).lower()
    for marca, nome in _PASTAS_NAVEGADOR:
        if marca in texto:
            return nome
    return "Navegador"


def abas_firefox(perfis: list[Path] | None = None) -> list[dict]:
    """Abas recuperáveis do sessionstore, com o instante do último acesso.

    Só leitura: nada é escrito no perfil. Devolve abas não fixadas e não vazias.
    """
    if perfis is None:
        forca = os.environ.get("TAMPA_FIREFOX")
        bases = ([Path(forca)] if forca else [
            # Zen (baseado no Firefox) guarda o perfil fora da pasta do Firefox
            Path.home() / ".zen",
            Path.home() / ".librewolf",
            Path.home() / ".waterfox",
            Path.home() / ".mozilla/firefox",
            # flatpaks
            Path.home() / ".var/app/app.zen_browser.zen/.zen",
            Path.home() / ".var/app/org.mozilla.firefox/.mozilla/firefox",
            Path.home() / ".var/app/io.github.zen_browser.zen/.zen",
            # snap
            Path.home() / "snap/firefox/common/.mozilla/firefox",
        ])
        perfis = []
        for base in bases:
            if not base.is_dir():
                continue
            try:
                filhos = list(base.iterdir())
            except OSError:
                continue
            perfis += [p for p in filhos if (p / "sessionstore-backups").is_dir()]
    abas: list[dict] = []
    vistos: set[tuple[str, str]] = set()
    for perfil in perfis:
        for nome in ("recovery.jsonlz4", "recovery.baklz4", "previous.jsonlz4"):
            arq = perfil / "sessionstore-backups" / nome
            if not arq.exists():
                continue
            try:
                dados = json.loads(_descomprimir(arq.read_bytes()) or b"{}")
            except (OSError, ValueError):
                continue
            for janela in dados.get("windows", []):
                for aba in janela.get("tabs", []):
                    if aba.get("pinned"):
                        continue
                    entradas = aba.get("entries") or []
                    if not entradas:
                        continue
                    idx = min(max(0, aba.get("index", 1) - 1), len(entradas) - 1)
                    entrada = entradas[idx]
                    url = entrada.get("url", "")
                    if url.startswith(_URLS_IGNORADAS) or not url:
                        continue
                    chave = (url, entrada.get("title", ""))
                    if chave in vistos:
                        continue
                    vistos.add(chave)
                    abas.append({
                        "titulo": (entrada.get("title") or url)[:120],
                        "url": url,
                        "ultimo_uso": float(aba.get("lastAccessed", 0)) / 1000.0,
                        "janela": dados.get("selectedWindow", 1),
                        "arquivo": str(arq),
                        "perfil": perfil.name,
                        # o nome do navegador vem da pasta do perfil, não de
                        # um chute: ~/.zen é Zen, ~/.mozilla é Firefox
                        "navegador": _navegador_do_perfil(perfil),
                    })
            break
    return abas


def resumo_abas(curto: bool = False) -> str:
    """Texto curtinho para o rodapé: quantas abas e, se zero, por quê."""
    abas = abas_firefox()
    if abas:
        return f"{len(abas)} lidas" if curto else f"{len(abas)} (Zen/Firefox)"
    perfis = _perfis_encontrados()
    if not perfis:
        return "0 sem perfil" if curto else "0 (nenhum perfil do Firefox/Zen encontrado)"
    if _zen_rodando():
        return ("0 sessão aberta" if curto else
                "0 (o Zen está aberto e ainda não gravou o sessionstore; "
                "importante: abrir o TAMPA duas vezes encerra a sessão anterior)")
    return "0 perfil sem abas" if curto else "0 (perfil achado, sessionstore sem abas usáveis)"


def _zen_rodando() -> bool:
    return any(p.tipo in ("navegador", "firefox-conteudo")
               for p in listar_processos())


def _perfis_encontrados() -> list[Path]:
    bases = [Path.home() / ".zen", Path.home() / ".mozilla/firefox",
             Path.home() / ".librewolf"]
    saida = []
    for base in bases:
        if not base.is_dir():
            continue
        try:
            saida += [p for p in base.iterdir() if (p / "sessionstore-backups").is_dir()]
        except OSError:
            pass
    return saida


# ------------------------------------------------------------------ alvos

@dataclass
class Alvo:
    chave: str
    tipo: str
    app: str
    titulo: str
    pid: int | None
    rss: int
    cpu: float
    ultimo_uso: float
    ocioso: float
    motivo: str = ""
    pode_fechar: bool = True
    como: str = ""
    pids: list[int] = field(default_factory=list)   # grupo inteiro (app com vários processos)

    @property
    def mb(self) -> float:
        return self.rss / (1024 * 1024)

    @property
    def ocioso_txt(self) -> str:
        m = int(self.ocioso // 60)
        return "agora" if m < 1 else (f"{m} min" if m < 60 else f"{m // 60} h {m % 60:02d}")

    def linha(self) -> dict:
        d = asdict(self)
        d["mb"] = round(self.mb, 1)
        d["ocioso_txt"] = self.ocioso_txt
        return d


class Coletor:
    """Reúne a matéria-prima. Cada método pode ser trocado por um dublê nos testes."""

    def pressao(self) -> Pressao:
        return medir_pressao()

    def processos(self) -> list[Processo]:
        return listar_processos()

    def janelas(self) -> dict[int, str]:
        return janelas()

    def abas(self) -> list[dict]:
        return abas_firefox()

    def ociosidade_sistema(self) -> float:
        """Segundos desde o último input do usuário. /dev/input não é legível como
        usuário comum, então usamos o relógio de sessão do idle."""
        for cmd in (["xprintidle"], ["hyprctl", "cursorpos"]):
            out = _exec(cmd).strip()
            if out.isdigit():
                return int(out) / 1000.0
        minutos = _ler("/proc/uptime").split()
        return 0.0 if not minutos else 0.0


def montar_alvos(procs: list[Processo], titulos: dict[int, str], abas: list[dict],
                 cfg: dict, agora: float | None = None) -> list[Alvo]:
    agora = agora or time.time()
    for p in procs:                     # aceita processo cru ou já classificado
        if p.tipo == "app" and not p.app:
            _classificar(p)
    alvos: list[Alvo] = []

    # 0. quem é filho de navegador pertence à árvore do navegador, mesmo que o
    #    processo se chame "Isolated Web Content" ou "Web Content"
    donos = _navegador_da_arvore(procs)
    for p in procs:
        if p.pid in donos and p.tipo not in ("navegador", "renderer"):
            p.tipo = "firefox-conteudo" if "fire" not in donos[p.pid].lower() else "firefox-conteudo"
            p.app = donos[p.pid]

    # 1. navegadores: soma por árvore (pai + filhos identificados pelo cgroup/cmdline)
    por_pid = {p.pid: p for p in procs}
    arvores: dict[int, list[Processo]] = {}
    for p in procs:
        if p.tipo in ("navegador", "renderer", "firefox-conteudo"):
            raiz = p.pid
            vistos = set()
            while raiz in por_pid and por_pid[raiz].ppid in por_pid and raiz not in vistos:
                vistos.add(raiz)
                pai = por_pid[por_pid[raiz].ppid]
                if pai.tipo in ("navegador", "renderer", "firefox-conteudo"):
                    raiz = pai.pid
                else:
                    break
            arvores.setdefault(raiz, []).append(p)
    for raiz, membros in arvores.items():
        rss = sum(m.rss for m in membros)
        cpu = sum(m.cpu for m in membros)
        topo = por_pid[raiz]
        # o nome do processo-filho ("Isolated Web Content") não diz de quem é:
        # quem manda é o navegador dono da árvore
        dono = donos.get(raiz) or donos.get(membros[0].pid)
        if dono:
            topo.app = dono
            for m in membros:
                m.app = dono
        titulo = titulos.get(raiz, "")
        n_abas = len([a for a in abas]) if abas else 0
        alvos.append(Alvo(
            chave=f"arvore:{raiz}", tipo="navegador",
            app=topo.app or topo.nome,
            titulo=titulo or f"{len(membros)} processos",
            pid=raiz, rss=rss, cpu=cpu,
            ultimo_uso=0.0, ocioso=0.0,
            pode_fechar=False,
            como="processo principal: nunca é fechado",
            motivo=f"{len(membros)} processos · {n_abas} abas recuperáveis" if abas else f"{len(membros)} processos",
        ))

    # 2. abas do Firefox (fonte de verdade da ociosidade: sessionstore)
    for aba in abas:
        ocioso = max(0.0, agora - aba["ultimo_uso"]) if aba["ultimo_uso"] else float("inf")
        alvos.append(Alvo(
            chave=f"aba:{aba['url'][:120]}",
            tipo="aba", app=aba.get("navegador", "Navegador"),
            titulo=aba["titulo"],
            pid=None, rss=0, cpu=0.0,
            ultimo_uso=aba["ultimo_uso"], ocioso=ocioso,
            pode_fechar=False,
            como="aba do Firefox: fecha pelo navegador ou pelo arquivo de recuperação",
            motivo=aba["url"][:70],
        ))

    # 3. aplicativos comuns — agrupados pelo programa, não pelo pid: um app
    #    como o simpmusic aparece como 3 processos e virava 3 linhas na tela
    grupos: dict[str, list[Processo]] = {}
    for p in procs:
        if p.tipo != "app":
            continue
        if p.nome in cfg["protegidos"] or _e_o_proprio_tampa(p):
            continue
        if not (p.cmdline or "").strip():
            continue            # kernel thread: não é app, não há o que fechar
        if p.app in cfg["infra"] or _familia(p.app) in cfg["infra"]:
            continue            # encanamento: nunca é "o app que você esqueceu"
        nome = _alvo_do_bwrap(p.cmdline) or p.app or _programa(p.cmdline, p.nome)
        generico = nome.lower() in _GENERICOS or len(nome) <= 2
        chave_grupo = nome if generico else _familia(nome)
        if generico and p.rss < cfg["min_mb"] * 1024 * 1024 // 4:
            continue            # 'sleep 1', 'sh -c': não é app, é resto de script
        grupos.setdefault(chave_grupo, []).append(p)

    for nome, membros in grupos.items():
        # a janela do grupo manda no título; sem janela, o que o processo é
        com_janela = [m for m in membros if titulos.get(m.pid)]
        titulo = titulos[com_janela[0].pid] if com_janela else ""
        pesado = max(membros, key=lambda m: m.rss)
        titulo = titulo or _o_que_e(pesado)
        if len(membros) > 1:
            distintos = sorted({_programa(m.cmdline, m.nome)
                                for m in membros})[:3]
            outros = [d for d in distintos if d.lower() != nome.lower()]
            if len(distintos) > 1 and outros:
                titulo = f"{len(membros)} processos: " + ", ".join(distintos)
            else:
                titulo = f"{len(membros)} processos"
        pids = [m.pid for m in membros]
        alvos.append(Alvo(
            chave=(f"pid:{pids[0]}" if len(pids) == 1
                   else "grupo:" + ",".join(str(x) for x in sorted(pids))),
            tipo="app", app=nome, titulo=_encurtar_meio(titulo, 70),
            pid=pids[0], rss=sum(m.rss for m in membros),
            cpu=sum(m.cpu for m in membros),
            ultimo_uso=0.0, ocioso=0.0,
            pode_fechar=True,
            como="SIGTERM no processo (educado: ele salva e sai)",
            motivo=(os.path.basename(membros[0].cmdline.split()[0])
                    if membros[0].cmdline else membros[0].nome),
        ))
        alvos[-1].pids = pids
    return alvos


_NOMES_GENERICOS = {
    "sh", "bash", "dash", "zsh", "fish", "python", "python3", "node", "electron",
    "java", "perl", "ruby", "env", "wine", "wine64", "steam", "sh", "tmux", "xterm",
}


def _familia(nome: str) -> str:
    """`simpmusic-lyrics-sync` e `simpmusic-position` são o mesmo app.

    Só o primeiro pedaço antes do hífen entra como família quando ele tem
    tamanho suficiente para ser um nome de verdade (`qs` e `dms` ficam como
    estão; `gnome-shell` continua `gnome-shell`).
    """
    if not nome:
        return nome
    raiz = nome.split("-")[0].rstrip("_")
    if len(raiz) < 6 or nome in _NOMES_GENERICOS:
        return nome            # 'gnome-shell' fica inteiro; 'qs' e 'dms' também
    return raiz


def _encurtar_meio(texto: str, limite: int) -> str:
    texto = (texto or "").strip()
    if len(texto) <= limite:
        return texto
    return texto[: limite - 1] + "…"


def ordem_da_tela(alvos: list[Alvo], cfg: dict) -> list[Alvo]:
    """Ordem de leitura do painel.

    O alvo da decisão vem primeiro. Depois, quem está consumindo CPU AGORA —
    é o que trava a máquina e o que a coluna CPU mostra. Só então o peso, que
    é acumulado e não incomoda ninguém: o Zen de 2,5 GB parado há horas não
    pode empurrar o opencode a 311 MB para fora da tela.
    """
    escolhido = cfg.get("_escolhido") if isinstance(cfg, dict) else None
    chave = escolhido.chave if escolhido is not None else None

    def nota(a: Alvo) -> tuple:
        return (0 if a.chave == chave else 1,
                0 if a.cpu >= 0.5 else 1,
                -round(a.cpu, 1), -a.rss)
    return sorted(alvos, key=nota)


def pontuar(alvos: list[Alvo], pressao: Pressao) -> list[Alvo]:
    for a in alvos:
        ram_p = a.rss / pressao.ram_total if pressao.ram_total else 0.0
        cpu_p = min(1.0, a.cpu / 100.0 / pressao.nproc)
        a.motivo = a.motivo or ""
        setattr(a, "_consumo", ram_p * 0.7 + cpu_p * 0.3)
    return alvos


# ---------------------------------------------------------------- decisão

@dataclass
class Decisao:
    nivel: str            # ok | cheio | critico
    modo: str             # FECHAR_ABAS | GERENCIAR | AVISAR
    alvo: Alvo | None
    executar: bool
    porque: str
    pressao: Pressao = field(default_factory=Pressao)

    def linha(self) -> dict:
        return {
            "nivel": self.nivel, "modo": self.modo,
            "alvo": self.alvo.chave if self.alvo else None,
            "app": self.alvo.app if self.alvo else None,
            "executar": self.executar, "porque": self.porque,
            "pressao": {"ram": round(self.pressao.ram, 3), "cpu": round(self.pressao.cpu, 3)},
        }


def nivel_de(pressao: Pressao, cfg: dict) -> str:
    if pressao.ram >= cfg["ram_critica"] or pressao.cpu >= cfg["cpu_critica"]:
        return "critico"
    if pressao.ram >= cfg["ram"] or pressao.cpu >= cfg["cpu"]:
        return "cheio"
    return "ok"


def decidir(alvos: list[Alvo], pressao: Pressao, cfg: dict,
            ultima_acao: float = 0.0, agora: float | None = None) -> Decisao:
    agora = agora or time.time()
    nivel = nivel_de(pressao, cfg)
    modo = cfg["modo"]
    if nivel == "ok":
        return Decisao(nivel, modo, None, False, "pressão dentro do combinado", pressao)

    resfriando = (agora - ultima_acao) < cfg["cooldown"]
    criticos = [a for a in alvos if a.tipo in ("app", "aba", "navegador")]
    apps = [a for a in criticos if a.tipo == "app" and a.pode_fechar]
    abas = [a for a in criticos if a.tipo == "aba"]
    arvores = [a for a in criticos if a.tipo == "navegador"]

    if modo == "AVISAR":
        candidato = max(apps or arvores, key=lambda a: a.rss, default=None)
        return Decisao(nivel, modo, candidato, False,
                       "modo avisar: nada é fechado", pressao)

    if modo == "GERENCIAR":
        consumo = sorted((apps or arvores), key=lambda a: (a.rss, a.cpu), reverse=True)
        if not consumo:
            return Decisao(nivel, modo, None, False, "ninguém elegível", pressao)
        alvo = consumo[0]
        return Decisao(nivel, modo, alvo, not resfriando and cfg["fechar_abas"],
                       "maior consumo" + (" (aguardando resfriamento)" if resfriando else ""),
                       pressao)

    # FECHAR_ABAS — o modo da ideia: primeiro o que se esqueceu, depois o que pesa
    esquecidas = [a for a in abas if a.ocioso >= cfg["ocioso"]]
    if cfg["ordem"] == "maior_consumo":
        esquecidas.sort(key=lambda a: a.rss, reverse=True)
    else:
        esquecidas.sort(key=lambda a: (-a.ocioso, -a.rss))

    # processo que carrega a máquina sozinho e está aberto há tempo: também é
    # "esquecido", mesmo sem janela. É o caso do qs a 200 MB sem você usar.
    # quem come sozinho mais CPU do que o sistema inteiro está usando é o
    # suspeito: com a máquina a 9,8% e o qs a 200%, não há dúvida de quem trava
    piso = max(8.0, pressao.cpu * 30)
    travando = [a for a in apps if a.mb >= cfg["min_mb"] and a.cpu >= piso]
    travando.sort(key=lambda a: (a.cpu, a.mb), reverse=True)

    criticou = nivel == "critico"
    if esquecidas:
        alvo = esquecidas[0]
        porque = f"esquecida há {alvo.ocioso_txt}"
        if criticou:
            porque = "crítico: " + porque
    elif travando:
        alvo = travando[0]
        porque = (f"{alvo.app} está a {alvo.cpu:.0f}% de CPU "
                  f"e {alvo.mb:.0f} MB há tempo")
        if criticou:
            porque = "crítico: " + porque
    elif nivel != "ok" and arvores:
        # um navegador sozinho com 80% da RAM é o que está apertando a máquina.
        # Não matamos a árvore, mas apontamos as abas dele.
        gordo = max(arvores, key=lambda a: a.rss)
        fatia = gordo.rss / pressao.ram_total if pressao.ram_total else 0.0
        if fatia >= 0.5:
            irmas = [a for a in abas if a.app == gordo.app]
            alvo = irmas[0] if irmas else gordo
            porque = (f"o {gordo.app} sozinho ocupa {fatia * 100:.0f}% da RAM"
                      + ("" if irmas else " · feche abas ou reinicie o navegador"))
            if criticou:
                porque = "crítico: " + porque
            if resfriando:
                return Decisao(nivel, modo, alvo, False,
                               porque + " · aguardando resfriamento", pressao)
            return Decisao(nivel, modo, alvo,
                           bool(cfg["fechar_abas"]) and alvo.tipo == "aba",
                           porque, pressao)
        # não é o navegador: segue para o critério normal abaixo
        pesadas = sorted(abas, key=lambda a: a.rss, reverse=True)
        if nivel == "critico" and pesadas:
            alvo, porque = pesadas[0], "crítico: a mais pesada"
        else:
            gorduchos = sorted(apps, key=lambda a: a.rss, reverse=True)
            if gorduchos and nivel == "critico":
                alvo, porque = gorduchos[0], "crítico: o processo que mais consome"
            else:
                return Decisao(nivel, modo, None, False,
                               "nada pesado o bastante para valer a pena", pressao)
    else:
        pesadas = sorted(abas, key=lambda a: a.rss, reverse=True)
        if nivel == "critico" and pesadas:
            alvo, porque = pesadas[0], "crítico: a mais pesada"
        else:
            gorduchos = sorted(apps, key=lambda a: a.rss, reverse=True)
            if gorduchos and nivel == "critico":
                alvo, porque = gorduchos[0], "crítico: o processo que mais consome"
            else:
                if abas or apps:
                    motivo = ("nenhuma aba esquecida nem processo travando"
                              if not abas else
                              f"{len(abas)} abas, nenhuma esquecida há {cfg['ocioso'] // 60} min")
                else:
                    motivo = "nada para fechar agora"
                return Decisao(nivel, modo, None, False, motivo, pressao)
    if resfriando:
        return Decisao(nivel, modo, alvo, False, porque + " · aguardando resfriamento", pressao)
    return Decisao(nivel, modo, alvo, bool(cfg["fechar_abas"]), porque, pressao)


# ---------------------------------------------------------------- execução

def _registrar(evento: dict) -> None:
    try:
        DIR_ESTADO.mkdir(parents=True, exist_ok=True)
        with (DIR_ESTADO / "acoes.jsonl").open("a", encoding="utf-8") as f:
            f.write(json.dumps({"quando": time.strftime("%Y-%m-%dT%H:%M:%S"), **evento},
                               ensure_ascii=False) + "\n")
    except OSError:
        pass


def historico(limite: int = 30) -> list[dict]:
    try:
        linhas = (DIR_ESTADO / "acoes.jsonl").read_text("utf-8").splitlines()
    except OSError:
        return []
    saida = []
    for linha in reversed(linhas[-limite:]):
        try:
            saida.append(json.loads(linha))
        except ValueError:
            continue
    return saida


def executar(decisao: Decisao, simular: bool = False, matar=None) -> tuple[bool, str]:
    """Executa a decisão. `simular=True` só relata. `matar` permite injetar no teste."""
    alvo = decisao.alvo
    if alvo is None or not decisao.executar:
        return False, "nada a fazer"
    matar = matar or os.kill
    if alvo.tipo == "app" and alvo.pid:
        alvos_pid = alvo.pids or [alvo.pid]
        if simular:
            return True, (f"[simulado] SIGTERM em {alvo.app} "
                          f"(pid {', '.join(str(x) for x in alvos_pid)})")
        enviados = 0
        for pid in alvos_pid:
            try:
                matar(pid, signal.SIGTERM)
                enviados += 1
            except ProcessLookupError:
                continue
            except PermissionError:
                return False, f"sem permissão para {alvo.app} (pid {pid})"
        if not enviados:
            return False, f"{alvo.app} já não existia"
        _registrar({"acao": "sigterm", "app": alvo.app, "pid": alvo.pid,
                    "mb": round(alvo.mb, 1), "porque": decisao.porque})
        return True, f"SIGTERM em {alvo.app} (pid {alvo.pid}, {alvo.mb:.0f} MB)"

    if alvo.tipo == "aba":
        if simular:
            return True, f"[simulado] arquivar aba “{alvo.titulo}”"
        caminho = arquivar_aba(alvo)
        _registrar({"acao": "arquivar_aba", "titulo": alvo.titulo,
                    "arquivo": str(caminho), "porque": decisao.porque})
        return True, f"aba arquivada em {caminho}"

    return False, "tipo de alvo sem ação"


def arquivar_aba(alvo: Alvo) -> Path:
    """Guarda a aba num caderno markdown antes de qualquer coisa desaparecer."""
    destino = DIR_ESTADO / "abas-arquivadas.md"
    destino.parent.mkdir(parents=True, exist_ok=True)
    linha = f"- {time.strftime('%Y-%m-%d %H:%M')} — [{alvo.titulo}]({alvo.motivo})\n"
    with destino.open("a", encoding="utf-8") as f:
        f.write(linha)
    return destino


# ------------------------------------------------------------------ laço

class Motor:
    def __init__(self, cfg: dict | None = None, coletor=None, simular: bool = False,
                 forcar: str | None = None) -> None:
        self.cfg = cfg or carregar_config()
        self.coletor = coletor or Coletor()
        self.simular = simular
        self.forcar = forcar        # "cheio" | "critico": para ver a decisão a seco
        self.ultima_acao = 0.0
        self.ultimo: Decisao | None = None
        self.alvos: list[Alvo] = []
        self.abas: list[dict] = []

    def _aquecer_cpu(self, procs: list[Processo]) -> None:
        """Dá um tempo curto e relê, para a primeira tela não mostrar CPU zerada.

        Só a primeira rodada paga esse custo (0,4 s); o serviço e as rodadas
        seguintes medem normalmente pela diferença entre leituras.
        """
        _SMP.aquecer(procs)
        for p in procs:
            p.cpu = _SMP.processo(p.pid, _chave_cpu(p))

    def rodada(self, aquecer: bool = False) -> Decisao:
        pressao = self.coletor.pressao()
        if self.forcar:
            # finge pressão só na decisão: nada de medir diferente nem de mexer em /proc
            alvo = self.cfg["ram_critica"] + 0.02 if self.forcar == "critico" else self.cfg["ram"] + 0.02
            pressao = Pressao(ram=min(0.999, alvo), cpu=pressao.cpu,
                              ram_usada=pressao.ram_usada, ram_total=pressao.ram_total,
                              swap=pressao.swap, carga=pressao.carga, nproc=pressao.nproc)
        procs = self.coletor.processos()
        if aquecer:
            self._aquecer_cpu(procs)
        titulos = self.coletor.janelas()
        self.abas = self.coletor.abas()
        self.alvos = pontuar(montar_alvos(procs, titulos, self.abas, self.cfg), pressao)
        decisao = decidir(self.alvos, pressao, self.cfg, self.ultima_acao)
        if decisao.executar:
            ok, detalhe = executar(decisao, self.simular)
            if ok:
                self.ultima_acao = time.time()
                decisao.porque = f"{decisao.porque} → {detalhe}"
            else:
                decisao.porque = f"{decisao.porque} → falhou: {detalhe}"
        self.ultimo = decisao
        return decisao
