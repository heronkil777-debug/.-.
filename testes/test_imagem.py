"""Testes do gerador de imagem: o runtime tem que ler o que ele escreve."""
from __future__ import annotations

import shutil
import struct
import subprocess
import tempfile
import unittest
import zlib
from pathlib import Path

from packaging import imagem

RAIZ = Path(__file__).resolve().parent.parent


class CasoImagem(unittest.TestCase):
    def setUp(self) -> None:
        self._temp = tempfile.TemporaryDirectory()
        self.tmp = Path(self._temp.name)

    def tearDown(self) -> None:
        self._temp.cleanup()

    def _arvore(self) -> Path:
        origem = self.tmp / "arvore"
        (origem / "etc").mkdir(parents=True)
        (origem / "etc" / "marca").write_text("TAMPA\n")
        (origem / "AppRun").write_text("#!/bin/sh\necho TAMPA\n")
        (origem / "AppRun").chmod(0o755)
        (origem / "atalho").symlink_to("etc/marca")
        return origem

    def test_superbloco_aponta_para_as_tabelas(self):
        origem = self._arvore()
        destino = self.tmp / "img.sqfs"
        resumo = imagem.gerar(origem, destino)

        (magic, inodes, _mtime, bloco, _frags, comp, _blog, _flags,
         ids, maj, mi, _raiz, usado, *_resto) = imagem._ler_super(destino)
        self.assertEqual(magic, imagem.MAGIA)
        self.assertEqual((maj, mi), (4, 0))
        self.assertEqual(comp, 1)               # gzip
        self.assertEqual(bloco, imagem.BLOCO)
        self.assertEqual(inodes, resumo["inodes"])
        self.assertEqual(inodes, 5)             # raiz, etc, marca, AppRun, atalho
        self.assertEqual(ids, 1)
        self.assertLessEqual(usado, destino.stat().st_size)
        self.assertEqual(destino.stat().st_size % 4096, 0)  # kernel lê em páginas

    def test_primeiro_bloco_de_metadados_descomprime(self):
        origem = self._arvore()
        destino = self.tmp / "img.sqfs"
        imagem.gerar(origem, destino)

        dados = destino.read_bytes()
        _magic, _inodes, _m, _b, _f, _c, _bl, _fl, _ids, _maj, _mi, _r, _u, _idt, _xat, inicio_inodes, inicio_dirs, _ft, _lt = imagem._ler_super(destino)
        cabecalho = struct.unpack_from("<H", dados, inicio_inodes)[0]
        tamanho = cabecalho & 0x7FFF
        corpo = dados[inicio_inodes + 2:inicio_inodes + 2 + tamanho]
        conteudo = corpo if cabecalho & 0x8000 else zlib.decompress(corpo)
        self.assertIn(len(conteudo), (8192, 4))
        self.assertIn(struct.unpack_from("<H", conteudo, 0)[0], (1, 2))
        self.assertGreater(inicio_dirs, inicio_inodes)

    def test_runtime_extrai_o_que_foi_gerado(self):
        gcc = shutil.which("gcc")
        if not gcc:
            self.skipTest("sem gcc")
        runtime = self.tmp / "runtime"
        fonte = RAIZ / "build" / "runtime.c"
        tentativas = [
            [gcc, "-O2", "-o", str(runtime), str(fonte), "-lz"],
            [gcc, "-O2", "-o", str(runtime), str(fonte),
             "-I/tmp/zdep/include", "-L/tmp/zdep/lib", "-lz"],
        ]
        for cmd in tentativas:
            if subprocess.run(cmd, capture_output=True, text=True).returncode == 0:
                break
        else:
            self.skipTest("sem zlib para compilar o runtime")

        origem = self._arvore()
        (origem / "lib").mkdir()
        (origem / "lib" / "grande.bin").write_bytes(b"x" * (300 * 1024))
        imagem.gerar(origem, self.tmp / "img.sqfs")

        appimage = self.tmp / "t.AppImage"
        appimage.write_bytes(runtime.read_bytes() + (self.tmp / "img.sqfs").read_bytes())
        appimage.chmod(0o755)

        saida = self.tmp / "extraido"
        saida.mkdir()
        r = subprocess.run([str(appimage), "--appimage-extract"], cwd=saida,
                           capture_output=True, text=True, timeout=180)
        self.assertEqual(r.returncode, 0, r.stderr)

        raiz = saida / "squashfs-root"
        self.assertEqual((raiz / "etc" / "marca").read_text(), "TAMPA\n")
        self.assertEqual((raiz / "lib" / "grande.bin").stat().st_size, 300 * 1024)
        self.assertTrue((raiz / "atalho").is_symlink())
        self.assertTrue((raiz / "AppRun").stat().st_mode & 0o111)

    def test_arquivo_grande_vai_para_blocos_e_comprime(self):
        origem = self.tmp / "arvore"
        origem.mkdir()
        conteudo = bytes(range(256)) * 1000  # 256 KB: 2 blocos cheios
        (origem / "dados.bin").write_bytes(conteudo)
        (origem / "pequeno.txt").write_bytes(b"linha\n" * 20)
        destino = self.tmp / "img.sqfs"
        resumo = imagem.gerar(origem, destino)
        self.assertGreaterEqual(resumo["fragmentos"], 1)
        self.assertLess(destino.stat().st_size, len(conteudo))


if __name__ == "__main__":
    unittest.main()
