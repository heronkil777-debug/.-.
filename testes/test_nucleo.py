"""Testes do núcleo do TAMPA — rodam sem rede, sem janela, sem root.

    python3 -m unittest discover -s testes -v
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
import time
import unittest
import zlib
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import tampa.nucleo as n


def proc(pid, ppid, nome, cmd, rss_mb, cpu=0.0, tipo=None, app=""):
    p = n.Processo(pid=pid, ppid=ppid, nome=nome, cmdline=cmd,
                   rss=int(rss_mb * 1024 * 1024), cpu=cpu,
                   usuario="eu", cgroup="", inicio=1.0)
    if tipo:
        p.tipo, p.app = tipo, app
    return p


def pressao(ram=0.5, cpu=0.2, total_mb=8000):
    return n.Pressao(ram=ram, cpu=cpu, ram_usada=int(ram * total_mb * 1024 * 1024),
                     ram_total=total_mb * 1024 * 1024, swap=0.0, carga=1.0, nproc=4)


CFG = dict(n.PADRAO)


class TestLeituras(unittest.TestCase):
    def test_memoria_real(self):
        ram, usada, total, swap = n.ler_memoria()
        self.assertGreater(total, 0, "leu MemTotal")
        self.assertTrue(0.0 <= ram <= 1.0)
        self.assertGreater(usada, 0)
        self.assertTrue(0.0 <= swap <= 1.0)

    def test_pressao_tem_forma(self):
        p = n.medir_pressao()
        self.assertGreater(p.nproc, 0)
        self.assertTrue(0 <= p.ram <= 1)
        self.assertIn("RAM", p.resumo())

    def test_processos_proprios(self):
        procs = n.listar_processos(somente_meus=True)
        self.assertTrue(any(p.pid == os.getpid() for p in procs), "achou a si mesmo")
        for p in procs:
            self.assertGreater(p.rss, 0)

    def test_config_ida_e_volta(self):
        with tempfile.TemporaryDirectory() as d:
            caminho = Path(d) / "config.json"
            cfg = dict(n.PADRAO, ram=0.5, modo="AVISAR")
            n.salvar_config(cfg, caminho)
            lido = n.carregar_config(caminho)
            self.assertEqual(lido["ram"], 0.5)
            self.assertEqual(lido["modo"], "AVISAR")
            self.assertNotIn("lixo", lido)

    def test_config_quebrada_cai_no_padrao(self):
        with tempfile.TemporaryDirectory() as d:
            caminho = Path(d) / "c.json"
            caminho.write_text("{isso não é json", "utf-8")
            self.assertEqual(n.carregar_config(caminho)["ram"], n.PADRAO["ram"])


class TestClassificacao(unittest.TestCase):
    def test_renderer_e_navegador(self):
        p1 = proc(10, 1, "chrome", "/usr/lib/chromium/chrome --type=renderer --application-name=Slack", 300)
        p2 = proc(11, 1, "firefox", "/usr/lib/firefox/firefox", 200)
        p3 = proc(12, 11, "firefox", "/usr/lib/firefox/firefox -contentproc -childID 1 Isolated Web Content", 400)
        for p in (p1, p2, p3):
            n._classificar(p)
        self.assertEqual(p1.tipo, "renderer")
        self.assertEqual(p1.app, "Slack")
        self.assertEqual(p2.tipo, "navegador")
        self.assertEqual(p3.tipo, "firefox-conteudo")

    def test_arvore_soma_filhos(self):
        procs = [proc(100, 1, "firefox", "/usr/lib/firefox/firefox", 200, 5.0),
                 proc(101, 100, "firefox", "firefox -contentproc Isolated Web Content", 500, 20.0),
                 proc(102, 100, "firefox", "firefox -contentproc Isolated Web Content", 300, 10.0),
                 proc(200, 1, "vlc", "vlc filme.mkv", 150, 40.0)]
        alvos = n.montar_alvos(procs, {100: "Mozilla Firefox"}, [], CFG)
        arvore = next(a for a in alvos if a.tipo == "navegador")
        self.assertEqual(arvore.pid, 100)
        self.assertAlmostEqual(arvore.mb, 1000, delta=1)
        self.assertFalse(arvore.pode_fechar, "processo principal nunca é vítima")
        vlc = next(a for a in alvos if a.app == "vlc")
        self.assertTrue(vlc.pode_fechar)

    def test_protegido_nunca_entra(self):
        procs = [proc(300, 1, "systemd", "/usr/lib/systemd/systemd --user", 90),
                 proc(301, 1, "gnome-shell", "/usr/bin/gnome-shell", 400)]
        alvos = n.montar_alvos(procs, {}, [], CFG)
        self.assertEqual(alvos, [])


class TestDecisao(unittest.TestCase):
    def setUp(self):
        self.abas = [
            {"titulo": "Receita de pão", "url": "https://pao.example", "ultimo_uso": time.time() - 3600,
             "janela": 1, "arquivo": "x", "perfil": "p"},
            {"titulo": "Docs", "url": "https://docs.example", "ultimo_uso": time.time() - 120,
             "janela": 1, "arquivo": "x", "perfil": "p"},
        ]
        procs = [proc(100, 1, "firefox", "firefox", 900),
                 proc(200, 1, "krita", "krita desenho.kra", 1500, 30.0)]
        self.alvos = n.montar_alvos(procs, {}, self.abas, CFG)

    def test_tudo_calmo_nao_age(self):
        d = n.decidir(self.alvos, pressao(0.30, 0.10), CFG)
        self.assertEqual(d.nivel, "ok")
        self.assertFalse(d.executar)
        self.assertIsNone(d.alvo)

    def test_cheio_escolhe_a_aba_esquecida(self):
        d = n.decidir(self.alvos, pressao(0.85, 0.10), CFG)
        self.assertEqual(d.nivel, "cheio")
        self.assertEqual(d.alvo.tipo, "aba")
        self.assertIn("pão", d.alvo.titulo)
        self.assertIn("esquecida", d.porque)
        self.assertFalse(d.executar, "sem --fechar só sugere")

    def test_critico_pega_a_mais_pesada_quando_nao_ha_esquecida(self):
        alvos = [a for a in self.alvos if a.tipo != "aba"]
        for a in alvos:                      # ninguém "travando": só peso
            a.cpu = 0.0
        d = n.decidir(alvos, pressao(0.95, 0.2), CFG)
        self.assertEqual(d.nivel, "critico")
        self.assertEqual(d.alvo.app, "krita")
        self.assertIn("crítico", d.porque)

    def test_critico_com_aba_esquecida_prefere_a_aba(self):
        d = n.decidir(self.alvos, pressao(0.95, 0.2), CFG)
        self.assertEqual(d.alvo.tipo, "aba")

    def test_cooldown_segura_a_mao(self):
        agora = time.time()
        cfg = dict(CFG, fechar_abas=True, cooldown=60)
        d = n.decidir(self.alvos, pressao(0.85, 0.1), cfg, ultima_acao=agora - 5, agora=agora)
        self.assertFalse(d.executar)
        self.assertIn("resfriamento", d.porque)
        d2 = n.decidir(self.alvos, pressao(0.85, 0.1), cfg, ultima_acao=agora - 120, agora=agora)
        self.assertTrue(d2.executar)

    def test_ordem_maior_consumo(self):
        cfg = dict(CFG, ordem="maior_consumo")
        abas = [
            {"titulo": "velha e leve", "url": "https://a", "ultimo_uso": time.time() - 7200},
            {"titulo": "nova e pesada", "url": "https://b", "ultimo_uso": time.time() - 1000},
        ]
        alvos = n.montar_alvos([proc(9, 1, "firefox", "firefox", 500)], {}, abas, cfg)
        # sem rss por aba, o desempate é estável; o teste garante que a ordem não explode
        d = n.decidir(alvos, pressao(0.85, 0.0), cfg)
        self.assertIn(d.alvo.titulo, ("velha e leve", "nova e pesada"))

    def test_modo_avisar_nunca_executa(self):
        cfg = dict(CFG, modo="AVISAR", fechar_abas=True)
        d = n.decidir(self.alvos, pressao(0.95, 0.95), cfg)
        self.assertFalse(d.executar)

    def test_modo_gerenciar_mira_o_maior_consumo(self):
        cfg = dict(CFG, modo="GERENCIAR", fechar_abas=True)
        d = n.decidir(self.alvos, pressao(0.90, 0.1), cfg)
        self.assertEqual(d.alvo.app, "krita")
        self.assertIn("maior consumo", d.porque)

    def test_sem_alvo_elegivel_nao_quebra(self):
        d = n.decidir([], pressao(0.99, 0.99), dict(CFG, fechar_abas=True))
        self.assertIsNone(d.alvo)
        self.assertFalse(d.executar)

    def test_vitima_nunca_e_o_navegador(self):
        d = n.decidir(self.alvos, pressao(0.99, 0.99), dict(CFG, fechar_abas=True))
        self.assertNotEqual(d.alvo.tipo, "navegador")


class TestExecucao(unittest.TestCase):
    def test_simular_nao_mata(self):
        chamadas = []
        alvo = n.Alvo("pid:1", "app", "krita", "", 4242, 10**9, 0.0, 0.0, 0.0,
                      pode_fechar=True, como="")
        d = n.Decisao("critico", "GERENCIAR", alvo, True, "teste", pressao(0.95, 0.9))
        ok, detalhe = n.executar(d, simular=True, matar=lambda p, s: chamadas.append(p))
        self.assertTrue(ok)
        self.assertIn("[simulado]", detalhe)
        self.assertEqual(chamadas, [], "simulação não envia sinal")

    def test_sigterm_de_verdade_injetado(self):
        chamadas = []
        alvo = n.Alvo("pid:7", "app", "krita", "", 7, 10**9, 0.0, 0.0, 0.0, pode_fechar=True)
        d = n.Decisao("critico", "GERENCIAR", alvo, True, "teste", pressao(0.95, 0.9))
        with tempfile.TemporaryDirectory() as d_:
            os.environ["TAMPA_STATE"] = d_
            n.DIR_ESTADO = Path(d_)
            ok, detalhe = n.executar(d, matar=lambda p, s: chamadas.append((p, s)))
            self.assertTrue(ok)
            self.assertIn("SIGTERM", detalhe)
            self.assertEqual(chamadas[0][0], 7)
            self.assertIn("sigterm", (Path(d_) / "acoes.jsonl").read_text("utf-8"))
            self.assertTrue(n.historico(5))

    def test_processo_que_sumiu(self):
        def morre(pid, sig):
            raise ProcessLookupError
        alvo = n.Alvo("pid:8", "app", "krita", "", 1, 10**9, 0.0, 0.0, 0.0, pode_fechar=True)
        d = n.Decisao("critico", "GERENCIAR", alvo, True, "teste", pressao())
        ok, detalhe = n.executar(d, matar=morre)
        self.assertFalse(ok)
        self.assertIn("já não existia", detalhe)


class TestAbasFirefox(unittest.TestCase):
    def _perfil(self, raiz: Path, dados: dict, nome: str = "recovery.jsonlz4") -> Path:
        perfil = raiz / "abc.default"
        (perfil / "sessionstore-backups").mkdir(parents=True)
        corpo = zlib.compress(json.dumps(dados).encode())
        # plano B do leitor: "mozLz4" + zlib puro (sem o uint32 de tamanho)
        (perfil / "sessionstore-backups" / nome).write_bytes(b"mozLz4\x00\x00" + corpo)
        return perfil

    def test_le_abas_e_ignora_fixadas_e_vazias(self):
        dados = {"windows": [{"tabs": [
            {"index": 1, "lastAccessed": 1_700_000_000_000, "pinned": False,
             "entries": [{"url": "https://example.com/a", "title": "A"}]},
            {"index": 1, "lastAccessed": 1_700_000_100_000, "pinned": True,
             "entries": [{"url": "https://example.com/fixa", "title": "Fixa"}]},
            {"index": 1, "lastAccessed": 1_700_000_200_000,
             "entries": [{"url": "about:newtab", "title": "Nova aba"}]},
        ]}]}
        with tempfile.TemporaryDirectory() as d:
            perfil = self._perfil(Path(d), dados)
            abas = n.abas_firefox([perfil])
        self.assertEqual(len(abas), 1)
        self.assertEqual(abas[0]["url"], "https://example.com/a")
        self.assertAlmostEqual(abas[0]["ultimo_uso"], 1_700_000_000, delta=1)

    def test_arquivo_corrompido_nao_derruba(self):
        with tempfile.TemporaryDirectory() as d:
            perfil = Path(d) / "x.default"
            (perfil / "sessionstore-backups").mkdir(parents=True)
            (perfil / "sessionstore-backups" / "recovery.jsonlz4").write_bytes(b"lixo")
            self.assertEqual(n.abas_firefox([perfil]), [])

    def test_arquivar_escreve_caderno(self):
        with tempfile.TemporaryDirectory() as d:
            n.DIR_ESTADO = Path(d)
            alvo = n.Alvo("aba:x", "aba", "Firefox", "Receita de pão", None, 0, 0.0, 0.0, 3600,
                          motivo="https://pao.example")
            caminho = n.arquivar_aba(alvo)
            texto = caminho.read_text("utf-8")
            self.assertIn("Receita de pão", texto)
            self.assertIn("https://pao.example", texto)


class TestMotor(unittest.TestCase):
    def test_rodada_completa_com_dubles(self):
        class Falso:
            def pressao(self_inner):
                return pressao(0.93, 0.30)

            def processos(self_inner):
                return [proc(100, 1, "firefox", "firefox", 800),
                        proc(300, 1, "krita", "krita", 2000, 12.0)]

            def janelas(self_inner):
                return {100: "Mozilla Firefox"}

            def abas(self_inner):
                return [{"titulo": "Esquecida", "url": "https://x", "ultimo_uso": time.time() - 5400}]

        with tempfile.TemporaryDirectory() as d:
            n.DIR_ESTADO = Path(d)
            motor = n.Motor(dict(CFG, fechar_abas=True, cooldown=0), coletor=Falso())
            d1 = motor.rodada()
            self.assertEqual(d1.nivel, "critico")
            self.assertTrue(d1.executar)
            self.assertIn("arquivada", d1.porque)
            self.assertTrue((Path(d) / "abas-arquivadas.md").exists())
            # segunda rodada cai no cooldown recém-criado
            motor2 = n.Motor(dict(CFG, fechar_abas=True, cooldown=999), coletor=Falso())
            motor2.ultima_acao = time.time()
            self.assertFalse(motor2.rodada().executar)


if __name__ == "__main__":
    unittest.main(verbosity=2)
