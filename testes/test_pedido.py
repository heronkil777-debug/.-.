"""Testes do caminho "descrever em português → script → aplicar"."""
from __future__ import annotations

import os
import tempfile
import unittest
from pathlib import Path

from tampa import nucleo, pedido


class CasoPedido(unittest.TestCase):
    """HOME temporário para não encostar na config real de quem roda os testes."""

    def setUp(self) -> None:
        self._temp = tempfile.TemporaryDirectory()
        self.base = Path(self._temp.name)
        self._antes = {k: os.environ.get(k) for k in ("HOME", "TAMPA_STATE")}
        os.environ["HOME"] = str(self.base)
        os.environ["TAMPA_STATE"] = str(self.base / "estado")

    def tearDown(self) -> None:
        for chave, valor in self._antes.items():
            if valor is None:
                os.environ.pop(chave, None)
            else:
                os.environ[chave] = valor
        self._temp.cleanup()


    def test_pedido_do_exemplo_do_projeto(self):
        r = pedido.interpretar(
        "monitora a memória e a cpu e, quando ficar cheio, fecha as abas "
        "esquecidas há mais de meia hora; em crítico fecha o que mais consome")
        self.assertEqual(r.cfg["modo"], "FECHAR_ABAS")
        self.assertIs(r.cfg["fechar_abas"], True)
        self.assertEqual(r.cfg["ocioso"], 1800)
        self.assertEqual(r.cfg["ordem"], "mais_antiga")
        self.assertEqual(r.incerto, [])


    def test_limite_de_ram_em_porcentagem(self):
        r = pedido.interpretar("quando a memória passar de 85%, fecha tudo que estiver parado")
        self.assertEqual(r.cfg["ram"], 0.85)
        self.assertIs(r.cfg["fechar_abas"], True)


    def test_limite_de_cpu_e_ordem_por_consumo(self):
        r = pedido.interpretar("se a cpu passar de 90%, mata o processo que mais consome")
        self.assertEqual(r.cfg["cpu"], 0.90)
        self.assertEqual(r.cfg["ordem"], "maior_consumo")
        self.assertEqual(r.cfg["modo"], "FECHAR_ABAS")


    def test_modo_avisar_quando_nao_quer_fechar(self):
        r = pedido.interpretar("só me avisa quando a memória passar de 75%, não fecha nada")
        self.assertEqual(r.cfg["modo"], "AVISAR")
        self.assertEqual(r.cfg["ram"], 0.75)


    def test_limite_especifico_nao_contamina_o_outro(self):
        # "cpu passar de 90%" não pode virar limite de RAM
        r = pedido.interpretar("só me avisa quando a cpu passar de 90%")
        self.assertEqual(r.cfg["cpu"], 0.90)
        self.assertEqual(r.cfg["ram"], nucleo.PADRAO["ram"])
        self.assertEqual(r.cfg["modo"], "AVISAR")

    def test_dois_limites_na_mesma_frase(self):
        r = pedido.interpretar("memória acima de 80% e cpu acima de 75%")
        self.assertEqual((r.cfg["ram"], r.cfg["cpu"]), (0.80, 0.75))

    def test_tempo_ocioso_em_horas_e_minutos(self):
        self.assertEqual(pedido.interpretar("fecha abas paradas há 2 horas").cfg["ocioso"], 7200)
        self.assertEqual(pedido.interpretar("fecha abas paradas há 45 minutos").cfg["ocioso"], 2700)
        self.assertEqual(pedido.interpretar("fecha abas esquecidas há meia hora").cfg["ocioso"], 1800)


    def test_autostart_reconhecido(self):
        r = pedido.interpretar("fecha abas esquecidas e inicia junto com o sistema")
        self.assertIs(r.autostart, True)


    def test_texto_vazio_mantem_padrao(self):
        r = pedido.interpretar("")
        self.assertEqual(r.cfg, nucleo.carregar_config())
        self.assertTrue(r.incerto)  # avisa que não entendeu nada


    def test_chromium_avisa_que_nao_le_abas(self):
        r = pedido.interpretar("fecha as abas esquecidas do chrome quando encher a memória")
        self.assertTrue(any("Chromium" in aviso for aviso in r.incerto))


    def test_script_e_bash_valido_e_tem_config(self):
        r = pedido.interpretar("memória acima de 80%, fecha abas paradas há 30 minutos")
        texto = pedido.gerar_script(r, "/usr/bin/tampa", nome="tampa.sh")
        self.assertTrue(texto.startswith("#!/usr/bin/env bash"))
        self.assertIn("--vigiar", texto)
        self.assertIn('"ram": 0.8', texto)
        destino = pedido.salvar_script(r, self.base / "tampa.sh", "/usr/bin/tampa")
        self.assertTrue(destino.exists())
        self.assertTrue(os.access(destino, os.X_OK))


    def test_script_sem_autostart_nao_cria_atalho(self):
        r = pedido.interpretar("fecha abas esquecidas quando a memória passar de 80%")
        texto = pedido.gerar_script(r, "/usr/bin/tampa")
        self.assertNotIn("autostart", texto.lower())


    def test_aplicar_grava_unidade_e_config(self):
        r = pedido.interpretar("fecha abas esquecidas quando a memória passar de 80%")
        plano = pedido.aplicar(r, executavel="/caminho/TAMPA.AppImage", simular=True)
        self.assertTrue(plano["config"].startswith(str(self.base)))
        self.assertTrue(plano["script"].startswith("#!/usr/bin/env bash"))
        self.assertIn("simulado", plano)


    def test_interpretar_respeita_config_anterior(self):
        anterior = nucleo.carregar_config()
        anterior["min_mb"] = 999
        r = pedido.interpretar("fecha abas esquecidas há 1 hora", base=anterior)
        self.assertEqual(r.cfg["min_mb"], 999)
        self.assertEqual(r.cfg["ocioso"], 3600)


if __name__ == "__main__":
    unittest.main()
