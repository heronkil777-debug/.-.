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
