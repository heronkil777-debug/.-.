"""Regressões dos defeitos vistos na tela: abas em branco, ícones quadrados,
abas vistas: 0 e o risco do TAMPA se auto-matar."""

import json
import os
import struct
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

from tampa import cli, nucleo

try:
    import lz4.block as _lz4
except ImportError:
    _lz4 = None


def _mozlz4(carga: bytes) -> bytes:
    """Monta o formato real do Firefox: mozLz40\\0 + tamanho + bloco LZ4 cru."""
    return (nucleo.MAGIC_MOZLZ4 + struct.pack("<I", len(carga))
            + _lz4.compress(carga, store_size=False))


@unittest.skipIf(_lz4 is None, "lz4.block ausente: não dá para gerar mozlz4 real")
class TestDescompressorMozlz4(unittest.TestCase):
    def test_ida_e_volta_com_lz4_real(self):
        for carga in (b"", b"a", b"x" * 4096, json.dumps(
                {"windows": [{"tabs": []}]}).encode(),
                bytes(range(256)) * 40):
            self.assertEqual(nucleo._descomprimir(_mozlz4(carga)), carga)

    def test_json_cru_sem_magic_continua_funcionando(self):
        self.assertEqual(nucleo._descomprimir(b'{"a":1}'), b'{"a":1}')

    def test_lixo_devolve_none_em_vez_de_explodir(self):
        self.assertIsNone(nucleo._descomprimir(b"mozLz40\x00\xff\xff\xff\xff"))


@unittest.skipIf(_lz4 is None, "lz4.block ausente")
class TestAbasDoZen(unittest.TestCase):
    def setUp(self):
        self.casa = Path(tempfile.mkdtemp())
        self.perfil = self.casa / ".zen" / "abc123.default-release"
        (self.perfil / "sessionstore-backups").mkdir(parents=True)
        self.agora = time.time()
        self._env = mock.patch.dict(os.environ, {"HOME": str(self.casa)})
        self._env.start()

    def tearDown(self):
        self._env.stop()

    def _gravar(self, estado):
        (self.perfil / "sessionstore-backups" / "recovery.jsonlz4").write_bytes(
            _mozlz4(json.dumps(estado).encode()))

    def test_le_perfil_do_zen_e_ignora_aba_fixada(self):
        self._gravar({"windows": [{"tabs": [
            {"pinned": True, "lastAccessed": self.agora * 1000,
             "entries": [{"url": "https://fixa", "title": "fixa"}]},
            {"pinned": False, "lastAccessed": (self.agora - 3600) * 1000,
             "entries": [{"url": "https://a", "title": "A"}]},
        ]}]})
        abas = nucleo.abas_firefox()
        self.assertEqual([a["titulo"] for a in abas], ["A"])
        self.assertGreaterEqual(abas[0]["ultimo_uso"], self.agora - 3700)

    def test_topico_com_url_nao_vira_aba_em_branco(self):
        self._gravar({"windows": [{"tabs": [
            {"pinned": False, "lastAccessed": self.agora * 1000,
             "entries": [{"url": "https://b", "title": ""}]},
        ]}]})
        abas = nucleo.abas_firefox()
        self.assertTrue(abas)
        self.assertTrue(abas[0]["titulo"].strip(), "título vazio vira linha em branco")

    def test_resumo_abas_nao_mente_sobre_o_zero(self):
        self.assertEqual(nucleo.resumo_abas(curto=True), "0 perfil sem abas")
        self._gravar({"windows": [{"tabs": [
            {"pinned": False, "lastAccessed": self.agora * 1000,
             "entries": [{"url": "https://a", "title": "A"}]}]}]})
        self.assertEqual(nucleo.resumo_abas(curto=True), "1 lidas")


class TestArvoreDeNavegador(unittest.TestCase):
    def _p(self, pid, ppid, nome, usuario="eu", cgroup=""):
        return nucleo.Processo(pid=pid, ppid=ppid, nome=nome, cmdline=nome,
                               rss=100 * 1024 * 1024, cpu=0.0, usuario=usuario,
                               cgroup=cgroup, inicio=0.0)

    def test_filho_de_nome_generico_herda_o_dono(self):
        procs = [self._p(1, 0, "zen-bin"), self._p(2, 1, "Web Content"),
                 self._p(3, 1, "WebExtensions"),
                 self._p(4, 1, "RDD Process")]
        linhas = nucleo.montar_alvos(procs, {}, [], dict(nucleo.PADRAO))
        navegador = [l for l in linhas if l.tipo == "navegador"]
        self.assertEqual(len(navegador), 1, "os filhos viraram linhas soltas")
        self.assertEqual(navegador[0].app.lower(), "zen")

    def test_alacritty_continua_fechavel(self):
        procs = [self._p(1, 0, "systemd"), self._p(2, 1, "alacritty")]
        linhas = nucleo.montar_alvos(procs, {}, [], dict(nucleo.PADRAO))
        self.assertIn("alacritty", [l.app for l in linhas])

    def test_o_proprio_tampa_nunca_e_alvo(self):
        procs = [self._p(os.getpid(), os.getppid(), "python3"),
                 self._p(4242, 1, "tampa")]
        linhas = nucleo.montar_alvos(procs, {}, [], dict(nucleo.PADRAO))
        nomes = [l.app for l in linhas]
        self.assertNotIn("tampa", nomes)
        self.assertFalse([l for l in linhas if l.pids and os.getpid() in l.pids])


class TestBarra(unittest.TestCase):
    def test_nao_usa_quadradinho_da_area_privada(self):
        for valor in (0.0, 0.1, 0.5, 0.766, 1.0):
            barra = cli.barra(valor, 22)
            self.assertEqual(len(barra), 22)
            self.assertFalse([c for c in barra if "\ue000" <= c <= "\uf8ff"],
                             f"glifo da área privada em {barra!r}")

    def test_meia_barra_representa_o_resto(self):
        self.assertTrue(cli.barra(0.766, 22).startswith("█" * 16))


class TestCpuDeVerdade(unittest.TestCase):
    """A tela mostrava 445% e 865% para qualque coisa: era o chute de 1 ms."""

    def test_primeira_leitura_e_zero_e_segunda_mede(self):
        amostrador = nucleo.AmostradorCPU()
        self.assertEqual(amostrador.processo(os.getpid(), "eu"), 0.0,
                         "primeira amostra não pode inventar porcentagem")
        tempo = 0.6
        amostrador._anterior["eu"] = (amostrador._anterior["eu"][0] - int(tempo * 100), 
                                      amostrador._anterior["eu"][1] - tempo)
        valor = amostrador.processo(os.getpid(), "eu")
        self.assertGreaterEqual(valor, 0.0)
        self.assertLess(valor, 100 * 200, "porcentagem absurda de novo")

    def test_cpu_de_processo_que_queima_fica_perto_de_100(self):
        import subprocess
        import sys as _sys
        queimador = subprocess.Popen([_sys.executable, "-c", "while True: pass"],
                                     start_new_session=True)
        try:
            amostrador = nucleo.AmostradorCPU()
            amostrador.processo(queimador.pid, "fogo")
            valor = 0.0
            for _ in range(6):
                time.sleep(0.25)
                valor = amostrador.processo(queimador.pid, "fogo")
                if valor > 50:
                    break
            self.assertGreater(valor, 50.0, "não mediu um processo que está a 100%")
            self.assertLess(valor, 250.0, f"porcentagem inventada: {valor}")
        finally:
            queimador.kill()
            queimador.wait()


class TestTelaNaoQuebra(unittest.TestCase):
    """O painel escrevia fora da tela e o curses derrubava tudo."""

    def test_colunas_cabem_em_terminal_estreito(self):
        for largura in (30, 40, 52, 64, 80, 120, 200):
            col = cli._colunas(largura)
            ultima = col["visiveis"][-1]
            self.assertGreaterEqual(col["alvo"], col[ultima] + col["larguras"][ultima] + 2,
                                    f"ALVO colado na coluna anterior em {largura}")
            self.assertLess(col["alvo"], largura, f"ALVO fora da tela em {largura}")
            total = col["alvo"] + col["larguras"]["alvo"]
            self.assertLessEqual(total, largura, f"tabela passa da tela em {largura}")

    def test_encurtar_respeita_o_limite(self):
        self.assertEqual(cli._encurtar("curto", 10), "curto")
        self.assertEqual(len(cli._encurtar("x" * 50, 10)), 10)

    def test_cor_da_linha_destaca_quem_trava_a_maquina(self):
        pesado = nucleo.Alvo("x", "app", "x", "", 1, 120, 300.0, 0.0, 0.0)
        self.assertEqual(cli._cor_da_linha(pesado), 4)
        leve = nucleo.Alvo("y", "app", "y", "", 2, 10, 0.0, 0.0, 0.0)
        self.assertEqual(cli._cor_da_linha(leve), 3)


class TestNaoSeMatar(unittest.TestCase):
    def test_shell_que_lancou_o_tampa_e_protegido(self):
        falsos = [nucleo.Processo(pid=os.getppid(), ppid=1, nome="bash", cmdline="bash",
                                  rss=1 << 20, cpu=0.0, usuario="eu", cgroup="",
                                  inicio=0.0)]
        alvos = nucleo.montar_alvos(falsos, {}, [], dict(nucleo.PADRAO))
        self.assertFalse([a for a in alvos if a.pids and os.getppid() in a.pids])

    def test_portal_e_sshd_nao_sao_intocaveis(self):
        protegidos = nucleo.PADRAO["protegidos"]
        for nome in ("xdg-desktop-por", "sshd", "flatpak-session"):
            self.assertNotIn(nome, protegidos, f"{nome} não derruba a sessão")
        for nome in ("systemd", "pipewire", "gnome-shell", "plasmashell"):
            self.assertIn(nome, protegidos)


class TestNomeDoPrograma(unittest.TestCase):
    """A tela mostrava '19', '30', '2157' e 'run' como nome de app."""

    def test_script_em_python_vira_o_nome_do_script(self):
        self.assertEqual(
            nucleo._programa("python3 /usr/lib/simpmusic-lyrics-sync.py", "python3"),
            "simpmusic-lyrics-sync")

    def test_modulo_python_mantem_o_ponto(self):
        self.assertEqual(nucleo._programa("/usr/bin/python3 -m http.server 8877", "python3"),
                         "http.server")

    def test_bash_c_nao_vira_o_nome_do_app(self):
        self.assertEqual(nucleo._programa('bash -c bash "$0/run.cmd" > log', "bash"), "run")

    def test_thread_numerica_nao_e_nome(self):
        self.assertEqual(nucleo._programa("", "2157"), "2157")
        self.assertEqual(nucleo._programa("", "node-MainThread8"), "node-MainThread")

    def test_binario_normal_fica_como_esta(self):
        self.assertEqual(nucleo._programa("/usr/share/dank-material-shell/qs -p quickshell", "qs"), "qs")


class TestAgrupamento(unittest.TestCase):
    def _p(self, pid, nome, cmd, mb):
        return nucleo.Processo(pid=pid, ppid=1, nome=nome, cmdline=cmd,
                               rss=int(mb * 1024 * 1024), cpu=0.0, usuario="eu",
                               cgroup="", inicio=0.0)

    def test_irmãos_do_mesmo_app_viram_uma_linha(self):
        procs = [self._p(10, "python3", "python3 /usr/lib/simpmusic-lyrics-sync.py", 20),
                 self._p(11, "python3", "python3 /usr/lib/simpmusic-position.py", 9)]
        alvos = [a for a in nucleo.montar_alvos(procs, {}, [], dict(nucleo.PADRAO))
                 if a.tipo == "app"]
        self.assertEqual(len(alvos), 1)
        self.assertEqual(alvos[0].app, "simpmusic")
        self.assertEqual(sorted(alvos[0].pids), [10, 11])
        self.assertEqual(alvos[0].mb, 29)

    def test_programas_diferentes_nao_se_juntam(self):
        procs = [self._p(10, "python3", "python3 /x/alpha-sync.py", 20),
                 self._p(11, "python3", "python3 /x/beta-position.py", 9)]
        alvos = [a for a in nucleo.montar_alvos(procs, {}, [], dict(nucleo.PADRAO))
                 if a.tipo == "app"]
        self.assertEqual(len(alvos), 2)

    def test_fechar_grupo_manda_sinal_para_todos_os_pids(self):
        enviados = []
        alvo = nucleo.Alvo("grupo:1,2", "app", "simpmusic", "", 1,
                           20 << 20, 0.0, 0.0, 0.0, pids=[1, 2])
        ok, detalhe = nucleo.executar(
            nucleo.Decisao("cheio", "MANUAL", alvo, True, "teste",
                           nucleo.Pressao(0.9, 0.1, 1, 1, 0.0, 0.0, 1)),
            matar=lambda pid, sig: enviados.append(pid))
        self.assertTrue(ok)
        self.assertEqual(enviados, [1, 2])


class TestTravandoAUmaquina(unittest.TestCase):
    """RAM a 78% com o qs a 200% de CPU e a tela dizia 'nada a fazer'."""

    def _alvo(self, app, mb, cpu, tipo="app"):
        return nucleo.Alvo(app, tipo, app, "", 1, int(mb * 1024 * 1024), cpu,
                           0.0, 0.0)

    def test_processo_pesado_e_quente_vira_alvo(self):
        pressao = nucleo.Pressao(0.79, 0.098, 4526 << 20, 5793 << 20, 0.57, 1.77, 8)
        alvos = [self._alvo("qs", 248, 200),
                 self._alvo("Zen", 4104, 25, "navegador")]
        d = nucleo.decidir(alvos, pressao, dict(nucleo.PADRAO))
        self.assertIsNotNone(d.alvo, "ignorou o processo travando a máquina")
        self.assertEqual(d.alvo.app, "qs")
        self.assertIn("CPU", d.porque)

    def test_processo_leve_nao_vira_alvo(self):
        pressao = nucleo.Pressao(0.79, 0.098, 4526 << 20, 5793 << 20, 0.57, 1.77, 8)
        alvos = [self._alvo("slurp", 15, 0)]
        d = nucleo.decidir(alvos, pressao, dict(nucleo.PADRAO))
        self.assertIsNone(d.alvo)


class TestFormatacaoDaTabela(unittest.TestCase):
    def test_mb_grande_nao_perde_digito(self):
        self.assertEqual(cli._mb(1248, 8), "1.248")
        self.assertEqual(cli._mb(1248, 4), "1.2k", "estreito demais precisa encurtar")

    def test_barra_colore_so_o_que_esta_cheio(self):
        barra = cli.barra(0.077, 22)
        cheio = barra.rstrip("·")
        self.assertLessEqual(len(cheio), 3, "barra vazia pintada inteira vira tarja")


class TestEntulhoDeInfraestrutura(unittest.TestCase):
    """A tela listava bwrap, flatpak, dbus e portal duas vezes como se fossem apps."""

    def _p(self, pid, nome, cmd, mb):
        return nucleo.Processo(pid=pid, ppid=1, nome=nome, cmdline=cmd,
                               rss=int(mb * 1024 * 1024), cpu=0.0, usuario="eu",
                               cgroup="", inicio=0.0)

    def test_encanamento_do_sistema_nao_aparece(self):
        procs = [self._p(1, "dbus-broker", "/usr/bin/dbus-broker-launch", 10),
                 self._p(2, "flatpak-portal", "/usr/lib/flatpak-portal", 40),
                 self._p(3, "xdg-desktop-portal", "/usr/lib/xdg-desktop-portal", 57),
                 self._p(4, "qs", "/usr/share/dms/qs", 273),
                 self._p(5, "gearlever", "gearlever", 158)]
        alvos = nucleo.montar_alvos(procs, {}, [], dict(nucleo.PADRAO))
        nomes = [a.app for a in alvos]
        self.assertEqual(nomes, ["gearlever"], f"entulho na lista: {nomes}")

    def test_bwrap_mostra_o_app_que_ele_embrulha(self):
        self.assertEqual(nucleo._alvo_do_bwrap("bwrap --args 76 -- /app/bin/gearlever"),
                         "gearlever")
        self.assertEqual(nucleo._alvo_do_bwrap("bwrap --args 76 --"), "")

    def test_portal_truncado_e_o_portal_inteiro_nao_se_dividem(self):
        # comm de /proc corta em 15 letras: sem o argv, viravam dois apps
        self.assertIn("xdg-desktop-portal", nucleo.PADRAO["infra"])
        self.assertIn("xdg-desktop-por", nucleo.PADRAO["infra"])


class TestNavegadorGordo(unittest.TestCase):
    def test_navegador_com_metade_da_ram_e_apontado(self):
        MEGA = 1024 * 1024
        pressao = nucleo.Pressao(0.79, 0.035, 4570 * MEGA, 5793 * MEGA, 0.469, 0.78, 8)
        alvos = [nucleo.Alvo("Zen", "navegador", "Zen", "", 1, 2576 * MEGA, 0.0, 0.0, 0.0)]
        d = nucleo.decidir(alvos, pressao, dict(nucleo.PADRAO))
        self.assertIsNotNone(d.alvo)
        self.assertIn("RAM", d.porque)
        self.assertFalse(d.executar, "navegador não se mata: no máximo arquiva abas")


class TestArvoreDoNavegadorNaoEngoleOrfaos(unittest.TestCase):
    """O mango sumia da lista porque o Zen 'adotava' todo processo com ppid 1."""

    def _p(self, pid, ppid, nome, cmd, mb):
        return nucleo.Processo(pid=pid, ppid=ppid, nome=nome, cmdline=cmd,
                               rss=int(mb * 1024 * 1024), cpu=0.0, usuario="eu",
                               cgroup="", inicio=0.0)

    def test_orfao_com_ppid_1_nao_pertence_ao_navegador(self):
        procs = [self._p(1, 999, "zen-bin", "/opt/zen/zen-bin", 2400),
                 self._p(2, 1, "Isolated Web Content", "/opt/zen/zen-bin -contentproc", 400),
                 self._p(10, 1, "mango", "mango", 53)]
        donos = nucleo._navegador_da_arvore(procs)
        self.assertEqual(donos.get(1), "Zen", "o navegador tem que se reconhecer")
        self.assertEqual(donos.get(2), "Zen", "filho real do navegador pertence à árvore")
        self.assertNotIn(10, donos, "o mango foi adotado pelo Zen")

    def test_conteudo_do_navegador_entra_na_conta(self):
        procs = [self._p(1, 999, "zen-bin", "/opt/zen/zen-bin", 2400),
                 self._p(2, 1, "Isolated Web Content", "/opt/zen/zen-bin -contentproc", 400)]
        alvos = nucleo.montar_alvos(procs, {}, [], dict(nucleo.PADRAO))
        navegador = [a for a in alvos if a.tipo == "navegador"]
        self.assertEqual(len(navegador), 1)
        self.assertEqual(navegador[0].mb, 2800)


class TestOrdemPorCpuAgora(unittest.TestCase):
    def test_processo_quente_pequeno_vem_antes_do_gigante_parado(self):
        MEGA = 1024 * 1024
        zen = nucleo.Alvo("Zen", "navegador", "Zen", "", 1, 2495 * MEGA, 4.0, 0.0, 0.0)
        mango = nucleo.Alvo("mango", "app", "mango", "", 2, 53 * MEGA, 5.0, 0.0, 0.0)
        self.assertEqual([a.app for a in nucleo.ordem_da_tela([zen, mango], {})][0], "mango")


class TestNomesLimpos(unittest.TestCase):
    def test_sufixo_de_arquivo_sai_do_nome(self):
        self.assertEqual(nucleo._limpar_nome("daemon.js"), "daemon")
        self.assertEqual(nucleo._limpar_nome("Roxinhoss.png"), "Roxinhoss")

    def test_node_com_script_no_meio_de_pasta_tecnica(self):
        self.assertEqual(nucleo._programa("node /usr/lib/gnome-shell/daemon.js", "node"),
                         "gnome-shell")

    def test_gnome_shell_nao_vira_gnome(self):
        self.assertEqual(nucleo._familia("gnome-shell"), "gnome-shell")
        self.assertEqual(nucleo._familia("simpmusic-lyrics-sync"), "simpmusic")

    def test_sleep_de_um_segundo_nao_aparece(self):
        MEGA = 1024 * 1024
        procs = [nucleo.Processo(pid=9, ppid=1, nome="sleep", cmdline="sleep 1",
                                 rss=4 * MEGA, cpu=0.0, usuario="eu", cgroup="",
                                 inicio=0.0)]
        alvos = nucleo.montar_alvos(procs, {}, [], dict(nucleo.PADRAO))
        self.assertEqual(alvos, [], "resto de script não é app")

    def test_sleeps_diferentes_nao_viram_apps_diferentes(self):
        MEGA = 1024 * 1024
        procs = [nucleo.Processo(pid=i, ppid=1, nome="sleep", cmdline=f"sleep {i}",
                                 rss=300 * MEGA, cpu=0.0, usuario="eu", cgroup="",
                                 inicio=0.0) for i in (1, 2)]
        alvos = nucleo.montar_alvos(procs, {}, [], dict(nucleo.PADRAO))
        self.assertEqual(len(alvos), 1, "dois 'sleep' viraram dois apps")
