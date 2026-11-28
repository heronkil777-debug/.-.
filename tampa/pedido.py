"""Do português para uma receita, da receita para um script, do script para o sistema.

O TAMPA não chama nenhum serviço de fora: a interpretação é por regras, o que
deixa tudo previsível, testável e offline. A ideia é simples:

    pedido:  "quando a memória passar de 80%, fecha as abas esquecidas há mais
              de meia hora e sobe junto com o sistema"
    receita: {modo: FECHAR_ABAS, ram: 0.80, ocioso: 1800, autostart: True, ...}
    script:  um .sh legível, com o `--vigiar` e o systemd no fim
    aplicar: escreve a config, a unidade do systemd e o autostart, e ativa

Cada passo é uma função pura (menos `aplicar`), então dá para testar o
interpretador sem tocar em nada do sistema.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
from dataclasses import dataclass, field
from pathlib import Path

from . import nucleo

# ------------------------------------------------------------------ dicionário
# Cada regra é (regex, campo, valor). A ordem importa: a primeira que casa vale.

NEGACOES = (
    r"n[ãa]o\s+(?:fech\w*|encerr\w*|mat\w*|derruba\w*)",
    r"sem\s+(?:fechar|encerrar|matar|derrubar)",
    r"n[ãa]o\s+quero\s+(?:que\s+)?fech\w*",
)

REGRAS_MODULO: list[tuple[str, str, object]] = [
    # quem observa
    (r"\b(cpu|processador)\b", "observar_cpu", True),
    (r"\b(mem[óo]ria|ram)\b", "observar_ram", True),
    # integração com o sistema
    (r"\b(junto\s+com\s+o\s+sistema|com\s+o\s+sistema|ao\s+ligar|(inici\w*|abr\w*|sobe)"
     r"\s+(com\s+o\s+sistema|sozinho|automatic\w*|no\s+boot)|autostart|no\s+boot|"
     r"assim\s+que\s+(eu\s+)?logar)\b", "autostart", True),
    (r"\b(n[ãa]o\s+(instal\w*|aplic\w*|ative)|s[óo]\s+(mostr\w*|ger\w*|exib\w*))\b",
     "aplicar", False),
]

# o que conta como "só avisar" e como "fechar de verdade"
AVISAR = r"\b(avis\w*|alert\w*|notific\w*|s[óo]\s+me\s+mostr\w*)\b"
FECHAR = r"\b(fech\w*|encerr\w*|mat\w*|derruba\w*|libera\w*)\b"
CONTEXTO_CRITICO = (
    r"(em|no|se\s+chegar\s+a|quando\s+ficar)\s+(o\s+)?cr[íi]tic\w*",
    r"\bcr[íi]tic\w*\b",
)

REGRAS_NUMERO: list[tuple[str, str, float]] = [
    (r"\b(?:ram|mem[óo]ria)\D{0,24}?(\d{1,2}(?:[.,]\d)?)\s*%", "ram", 100),
    (r"\b(\d{1,2}(?:[.,]\d)?)\s*%\s*(?:de\s+)?(?:ram|mem[óo]ria)", "ram", 100),
    (r"\b(?:cpu|processador)\D{0,24}?(\d{1,2}(?:[.,]\d)?)\s*%", "cpu", 100),
    (r"\b(\d{1,2}(?:[.,]\d)?)\s*%\s*(?:de\s+)?(?:cpu|processador)", "cpu", 100),
]

# tempo ocioso: "meia hora", "30 minutos", "2h", "uma hora e meia"
TEMPO_PALAVRAS = {
    "meia hora": 1800, "meia-hora": 1800, "hora e meia": 5400,
    "uma hora": 3600, "1 hora": 3600, "duas horas": 7200,
    "um minuto": 60, "meia dúzia de minutos": 360,
}


def _sem_acento(texto: str) -> str:
    tabela = str.maketrans("áàâãäéèêëíìîïóòôõöúùûüçñ", "aaaaaeeeeiiiiooooouuuucn")
    return texto.lower().translate(tabela)


@dataclass
class Receita:
    """O que o usuário pediu, já mastigado em campos do TAMPA."""

    texto: str = ""
    cfg: dict = field(default_factory=dict)
    autostart: bool = False
    aplicar: bool = True
    explicacao: list[str] = field(default_factory=list)
    incerto: list[str] = field(default_factory=list)
    pedido_servico: bool = True

    def resumo(self) -> dict:
        return {
            "pedido": self.texto,
            "config": self.cfg,
            "autostart": self.autostart,
            "explicacao": self.explicacao,
            "incerto": self.incerto,
        }


def interpretar(texto: str, base: dict | None = None) -> Receita:
    """Traduz uma frase em português numa receita do TAMPA.

    O que não for reconhecido fica em `incerto` — melhor assumir o padrão e
    avisar do que inventar.
    """
    cru = texto or ""
    t = _sem_acento(cru)
    cfg = dict(base or nucleo.carregar_config())
    receita = Receita(texto=cru, cfg=cfg)

    if not t.strip():
        receita.incerto.append("não veio nenhuma descrição; usei o padrão")
        receita.explicacao.append("padrão: fechar abas esquecidas quando a RAM passar de 78%")
        return receita

    negou_fechar = any(re.search(padrao, t) for padrao in NEGACOES)
    quer_avisar = re.search(AVISAR, t) is not None
    quer_fechar = re.search(FECHAR, t) is not None and not negou_fechar

    if quer_avisar and not quer_fechar:
        cfg["modo"] = "AVISAR"
        cfg["fechar_abas"] = False
        receita.explicacao.append("só avisa, não fecha nada")
    elif quer_fechar:
        cfg["fechar_abas"] = True
        if cfg.get("modo") == "AVISAR":
            cfg["modo"] = "FECHAR_ABAS"
        receita.explicacao.append("fecha de verdade")
    elif negou_fechar:
        cfg["fechar_abas"] = False
        receita.explicacao.append("não fecha nada, só indica")

    if re.search(r"\b(gerenci\w*|administr\w*)\b", t):
        cfg["modo"] = "GERENCIAR"
        cfg["fechar_abas"] = True
        receita.explicacao.append("modo gerenciar: cuida do processo inteiro")

    # "o que mais consome" no crítico é o comportamento padrão do FECHAR_ABAS:
    # só vira ordem geral quando a frase fala de consumo fora do crítico.
    fala_do_critico = any(re.search(p, t) for p in CONTEXTO_CRITICO)
    if re.search(r"\b(mais\s+pesad\w*|mais\s+consome|maior\s+consumo|o\s+que\s+mais\s+pesa)\b", t):
        if fala_do_critico and not re.search(r"\b(parado\w*|esquecid\w*|inativ\w*|antig\w*)\b", t):
            receita.explicacao.append("no crítico: cai o que mais consome")
        else:
            cfg["ordem"] = "maior_consumo"
            receita.explicacao.append("quem cai primeiro: o que mais consome")
    if re.search(r"\b(mais\s+antig\w*|esquecid\w*|inativ\w*|parado\w*|sem\s+uso)\b", t):
        cfg["ordem"] = "mais_antiga"
        receita.explicacao.append("quem cai primeiro: o mais antigo")

    for padrao, campo, valor in REGRAS_MODULO:
        if not re.search(padrao, t):
            continue
        if campo == "autostart":
            receita.autostart = True
            receita.explicacao.append("inicia junto com a sessão")
        elif campo == "aplicar":
            receita.aplicar = False
            receita.explicacao.append("não vai aplicar nada, só gerar")
        elif campo == "observar_ram":
            receita.explicacao.append("olhando a RAM")
        elif campo == "observar_cpu":
            receita.explicacao.append("olhando a CPU")

    for padrao, campo, escala in REGRAS_NUMERO:
        m = re.search(padrao, t)
        if m:
            valor = float(m.group(1).replace(",", "."))
            if 1 <= valor <= 100:
                cfg[campo] = round(valor / escala, 4)
                receita.explicacao.append(f"limite de {campo.upper()} em {valor:g}%")

    # limiares "quando passar de N" sem dizer do quê: vale para RAM (o caso do
    # pedido) — mas só se nenhum limite específico já foi encontrado
    ja_tem_limite = any(x.startswith("limite de ") for x in receita.explicacao)
    m = re.search(r"\b(?:passar|chegar|atingir|acima)\s+d[eoa]?\s*(\d{1,2})\s*%", t)
    if m and not ja_tem_limite:
        valor = int(m.group(1))
        if 1 <= valor <= 100:
            cfg["ram"] = round(valor / 100, 4)
            receita.explicacao.append(f"limite de RAM em {valor}%")

    # tempo ocioso
    ocioso: int | None = None
    for frase, segundos in TEMPO_PALAVRAS.items():
        if frase in t:
            ocioso = segundos
            break
    if ocioso is None:
        m = re.search(r"(\d{1,3})\s*(h|hora|horas)\b", t)
        if m:
            ocioso = int(m.group(1)) * 3600
        else:
            m = re.search(r"(\d{1,3})\s*(min|minuto|minutos)\b", t)
            if m:
                ocioso = int(m.group(1)) * 60
            else:
                m = re.search(r"(\d{1,2})\s*%?\s*(s|seg|segundos)\b", t)
                if m and "ocios" in t:
                    ocioso = int(m.group(1))
    if ocioso:
        cfg["ocioso"] = ocioso
        receita.explicacao.append(
            "aba esquecida depois de " + _duracao_txt(ocioso))

    # navegador / abas
    if re.search(r"\b(firefox|zen|librewolf)\b", t):
        cfg["navegador"] = "firefox"
        receita.explicacao.append("abas do Firefox (sessionstore, só leitura)")
    elif re.search(r"\b(chromium|chrome|brave|edge|vivaldi|opera)\b", t):
        cfg["navegador"] = "chromium"
        cfg["modo"] = "GERENCIAR" if cfg.get("modo") == "FECHAR_ABAS" else cfg["modo"]
        receita.incerto.append(
            "Chromium não expõe as abas sem extensão: nesse navegador o TAMPA "
            "cuida da janela inteira, não da aba")

    if re.search(r"\b(abas?|janelas?)\b", t) and "navegador" not in cfg:
        cfg["navegador"] = "firefox"
        receita.explicacao.append("procura abas no Firefox (o Chromium precisa de extensão)")

    if not receita.explicacao:
        receita.explicacao.append("não reconheci nada específico; mantive o padrão")
        receita.incerto.append("descrição sem termos conhecidos")

    if quer_avisar and not quer_fechar and cfg.get("modo") != "AVISAR":
        cfg["modo"] = "AVISAR"
        cfg["fechar_abas"] = False

    return receita


def _duracao_txt(segundos: int) -> str:
    if segundos % 3600 == 0 and segundos >= 3600:
        horas = segundos // 3600
        return "1 hora" if horas == 1 else f"{horas} horas"
    if segundos >= 60:
        minutos = segundos // 60
        return "1 minuto" if minutos == 1 else f"{minutos} minutos"
    return f"{segundos} segundos"


# --------------------------------------------------------------- script final

CABECALHO_SCRIPT = """#!/usr/bin/env bash
# TAMPA — script gerado a partir do seu pedido:
#   "{texto}"
#
# Rode como você mesmo (nada de sudo): ele configura o seu serviço de usuário.
# Para conferir sem mudar nada:   bash {nome} --conferir
# Para desfazer:                  bash {nome} --remover
set -euo pipefail
"""


def gerar_script(receita: Receita, executavel: str, nome: str = "tampa.sh") -> str:
    """Devolve o script que aplica a receita — legível e auditável."""
    cfg = receita.cfg
    linhas = [CABECALHO_SCRIPT.format(texto=receita.texto or "(sem descrição)", nome=nome)]
    linhas.append('AQUI="$(cd "$(dirname "$0")" && pwd)"')
    linhas.append(f'EXECUTAVEL="${{TAMPA_EXEC:-{executavel}}}"')
    linhas.append('CONFIG="${XDG_CONFIG_HOME:-$HOME/.config}/tampa/config.json"')
    linhas.append('UNIDADE="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/tampa.service"')
    if receita.autostart:
        linhas.append('ATALHO="${XDG_CONFIG_HOME:-$HOME/.config}/autostart/tampa.desktop"')
    linhas.append("")
    linhas.append('acao="${1:-aplicar}"')
    linhas.append("")
    linhas.append('if [ "$acao" = "--remover" ] || [ "$acao" = "remover" ]; then')
    linhas.append('    systemctl --user disable --now tampa.service 2>/dev/null || true')
    linhas.append('    rm -f "$UNIDADE"'
                  + (' "$ATALHO"' if receita.autostart else "") + "'")
    linhas.append('    systemctl --user daemon-reload 2>/dev/null || true')
    linhas.append('    echo "TAMPA removido do seu usuário."')
    linhas.append("    exit 0")
    linhas.append("fi")
    linhas.append("")
    linhas.append("mostrar() {")
    linhas.append('    echo "pedido:  ' + (receita.texto or "").replace('"', "'") + '"')
    linhas.append('    echo "modo:    ' + str(cfg.get("modo")) + '"')
    linhas.append('    echo "limites: RAM ' + f'{cfg.get("ram", 0) * 100:.0f}%'
                 + ' / CPU ' + f'{cfg.get("cpu", 0) * 100:.0f}%'
                 + ' · crítico ' + f'{cfg.get("ram_critica", 0) * 100:.0f}%'
                 + ' e ' + f'{cfg.get("cpu_critica", 0) * 100:.0f}%"')
    linhas.append('    echo "ocioso:  ' + _duracao_txt(int(cfg.get("ocioso", 900)))
                 + ' · fecha de verdade: ' + ("sim" if cfg.get("fechar_abas") else "não") + '"')
    linhas.append("}")
    linhas.append("")
    linhas.append('if [ "$acao" = "--conferir" ] || [ "$acao" = "conferir" ]; then')
    linhas.append("    mostrar")
    linhas.append('    echo')
    linhas.append('    echo "nada foi escrito. para aplicar: bash $0"')
    linhas.append("    exit 0")
    linhas.append("fi")
    linhas.append("")
    linhas.append('echo "== TAMPA: aplicando =="')
    linhas.append("mostrar")
    linhas.append("")
    linhas.append('mkdir -p "$(dirname "$CONFIG")" "$(dirname "$UNIDADE")"')
    linhas.append("cat > \"$CONFIG\" <<'CONFIG_FIM'")
    linhas.append(json.dumps({k: cfg[k] for k in nucleo.PADRAO if k in cfg},
                             indent=2, ensure_ascii=False))
    linhas.append("CONFIG_FIM")
    linhas.append("")
    linhas.append("cat > \"$UNIDADE\" <<UNIDADE_FIM")
    linhas.append(UNIDADE_SCRIPT.format(executavel="${EXECUTAVEL}",
                                        config="${CONFIG}",
                                        modo=cfg.get("modo", "FECHAR_ABAS"),
                                        fechar="--fechar" if cfg.get("fechar_abas") else ""))
    linhas.append("UNIDADE_FIM")
    linhas.append("")
    if receita.autostart:
        linhas.append("cat > \"$ATALHO\" <<ATALHO_FIM")
        linhas.append(ATALHO_SCRIPT.format(executavel="${EXECUTAVEL}"))
        linhas.append("ATALHO_FIM")
        linhas.append("")
    linhas.append("systemctl --user daemon-reload")
    linhas.append("systemctl --user enable --now tampa.service")
    linhas.append("")
    linhas.append('echo')
    linhas.append('echo "== pronto =="')
    linhas.append('echo "  painel:            $EXECUTAVEL"')
    linhas.append('echo "  ver a decisão:     $EXECUTAVEL --vigiar --uma-vez --simular"')
    linhas.append('echo "  estado do serviço: systemctl --user status tampa.service"')
    linhas.append('echo "  desfazer:          bash $0 --remover"')
    return "\n".join(linhas) + "\n"


UNIDADE_SCRIPT = """[Unit]
Description=TAMPA — vigia RAM/CPU e arquiva o que você esqueceu (gerado pelo seu pedido)
After=graphical-session.target

[Service]
Type=simple
Environment=TAMPA_CONFIG={config}
ExecStart={executavel} --vigiar --modo {modo} {fechar}
Restart=on-failure
RestartSec=10
Nice=5
IOSchedulingClass=idle

[Install]
WantedBy=default.target
"""

ATALHO_SCRIPT = """[Desktop Entry]
Type=Application
Name=TAMPA
Comment=Vigia RAM/CPU e arquiva o que você esqueceu aberto
Exec={executavel} --vigiar
Icon=tampa
Terminal=false
X-GNOME-Autostart-enabled=true
"""


# ------------------------------------------------------------------ aplicação

def _executavel() -> str:
    return os.environ.get("APPIMAGE") or shutil.which("tampa") or "tampa"


def aplicar(receita: Receita, executavel: str | None = None,
            simular: bool = False) -> dict:
    """Escreve config + unidade do systemd (+ autostart) e ativa o serviço."""
    exe = executavel or _executavel()
    casa = Path.home()
    unidade = casa / ".config/systemd/user/tampa.service"
    atalho = casa / ".config/autostart/tampa.desktop"
    config = casa / ".config/tampa/config.json"

    plano = {
        "config": str(config),
        "unidade": str(unidade),
        "atalho": str(atalho) if receita.autostart else None,
        "script": gerar_script(receita, exe, nome="tampa.sh"),
        "comandos": ["systemctl --user daemon-reload",
                     "systemctl --user enable --now tampa.service"],
    }
    if simular:
        plano["simulado"] = True
        return plano

    nucleo.salvar_config(receita.cfg, config)
    unidade.parent.mkdir(parents=True, exist_ok=True)
    unidade.write_text(UNIDADE_SCRIPT.format(
        config=config, executavel=exe, modo=receita.cfg.get("modo", "FECHAR_ABAS"),
        fechar="--fechar" if receita.cfg.get("fechar_abas") else ""), "utf-8")

    if receita.autostart:
        atalho.parent.mkdir(parents=True, exist_ok=True)
        atalho.write_text(ATALHO_SCRIPT.format(executavel=exe), "utf-8")

    resultados = []
    for cmd in plano["comandos"]:
        try:
            r = subprocess.run(cmd.split(), capture_output=True, text=True, timeout=25)
            resultados.append(f"{cmd} → rc={r.returncode}"
                              + (f" ({r.stderr.strip()[:100]})" if r.returncode else ""))
        except (OSError, subprocess.SubprocessError) as e:
            resultados.append(f"{cmd} → falhou: {e}")
    plano["resultados"] = resultados
    plano.pop("script")
    return plano


def salvar_script(receita: Receita, destino: Path, executavel: str | None = None) -> Path:
    """Grava o script gerado em disco com permissão de execução."""
    destino = Path(destino)
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_text(gerar_script(receita, executavel or _executavel(),
                                    nome=destino.name), "utf-8")
    destino.chmod(0o755)
    return destino
