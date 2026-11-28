"""Gera a imagem squashfs 4.0 (gzip) do TAMPA em Python puro.

Sem mksquashfs, sem root, sem FUSE: `gerar(raiz, destino)` escreve um arquivo
que o kernel monta e que o runtime do TAMPA (build/runtime.c) lê e extrai.

Layout gravado:

    superbloco (96 bytes)
    dados dos arquivos (blocos de 128 KiB; o rabo de cada arquivo vira fragmento)
    tabela de inodes    (blocos de metadados de 8 KiB)
    tabela de diretórios (blocos de metadados de 8 KiB)
    tabela de fragmentos (bloco de metadados + lista de ponteiros)
    tabela de ids        (bloco de metadados + lista de ponteiros)

Detalhes que importam e que são fáceis de errar (todos conferidos contra o
código do squashfs-tools 4.x):

* Um bloco de metadados começa com um ``uint16`` = tamanho | 0x8000 quando os
  dados **não** foram comprimidos. Blocos do meio têm sempre 8192 bytes
  descomprimidos — completamos com zeros para as referências (bloco<<16 | off)
  continuarem válidas.
* A entrada de diretório guarda ``size - 1`` e o cabeçalho guarda ``count - 1``;
  o nome vem logo depois dos 8 bytes da entrada e **não** tem NUL.
* ``fragment_table_start`` e ``id_table_start`` apontam para a **lista de
  ponteiros** (8 bytes cada), e não para o primeiro bloco de metadados.
"""
from __future__ import annotations

import os
import stat
import struct
import time
import zlib
from dataclasses import dataclass, field
from pathlib import Path

BLOCO = 128 * 1024        # block_size da imagem
BLOCO_LOG = 17            # log2(BLOCO)
META = 8192               # bloco de metadados
MAGIA = 0x73717368
INVALIDO = 0xFFFFFFFF

T_DIR, T_REG, T_SYMLINK = 1, 2, 3

MAX_ENTRADAS_CABECALHO = 256
MAX_NOME = 256


@dataclass
class No:
    nome: str
    caminho: Path
    tipo: int
    modo: int
    mtime: int
    alvo: str = ""
    tamanho: int = 0
    filhos: list["No"] = field(default_factory=list)
    # preenchidos durante a montagem
    numero: int = 0            # inode_number
    ref: int = 0               # referência (bloco << 16 | offset)
    blocos: list[int] = field(default_factory=list)
    fragmento: int = INVALIDO
    deslocamento: int = 0      # posição dentro do fragmento
    inicio_dados: int = 0      # bloco do primeiro pedaço de dados
    blocos_dados: int = 0      # quantos blocos cheios (comprimidos) existem
    emitido: bool = False      # o inode já saiu (blocos e fragmento definidos)
    inicio_lista: int = 0      # bloco do primeiro cabeçalho de listagem
    offset_lista: int = 0
    tamanho_lista: int = 0


class Escritor:
    """Escreve o arquivo da imagem e guarda as posições de cada pedaço."""

    def __init__(self, arquivo) -> None:
        self.f = arquivo
        self.total = 0

    def escrever(self, dados: bytes) -> int:
        pos = self.total
        self.f.write(dados)
        self.total += len(dados)
        return pos

    def posicao(self) -> int:
        return self.total


class TabelaMeta:
    """Fluxo de blocos de metadados de 8 KiB (inodes ou diretórios)."""

    def __init__(self) -> None:
        self.blocos: list[bytes] = []
        self.atual = bytearray()

    def posicao(self) -> tuple[int, int]:
        return len(self.blocos), len(self.atual)

    def caber(self, tamanho: int) -> bool:
        return len(self.atual) + tamanho <= META

    def reservar(self, dados: bytes) -> int:
        """Grava dados alinhados a um bloco; devolve a referência."""
        if not self.caber(len(dados)):
            self.fechar_bloco()
        bloco, pos = self.posicao()
        self.atual += dados
        if len(self.atual) == META:
            self.fechar_bloco()
        return (bloco << 16) | pos

    def acrescentar(self, dados: bytes) -> None:
        self.atual += dados
        if len(self.atual) >= META:
            self.fechar_bloco()

    def sobra(self) -> int:
        return META - len(self.atual)

    def fechar_bloco(self) -> None:
        if not self.atual:
            return
        if len(self.atual) < META:
            self.atual += b"\0" * (META - len(self.atual))
        self.blocos.append(bytes(self.atual))
        self.atual = bytearray()

    def bytes(self) -> bytes:
        """O fluxo completo, cada bloco de 8 KiB precedido do cabeçalho."""
        self.fechar_bloco()
        return b"".join(_bloco_meta(b) for b in self.blocos)


def _mangle(dados: bytes) -> tuple[bytes, bool]:
    """Comprime um bloco de metadados; devolve (bytes, foi_comprimido)."""
    comp = zlib.compress(dados, 9)
    if len(comp) < len(dados):
        return comp, True
    return dados, False


def _bloco_meta(dados: bytes) -> bytes:
    if len(dados) > META:
        raise ValueError("bloco de metadados maior que 8 KiB")
    corpo, comprimido = _mangle(dados)
    cabecalho = len(corpo) if comprimido else (len(corpo) | 0x8000)
    return struct.pack("<H", cabecalho) + corpo


def _listas_ponteiros(blocos: list[int]) -> bytes:
    return b"".join(struct.pack("<Q", b) for b in blocos)


# ----------------------------------------------------------------- varredura

def _varrer(caminho: Path, nome: str) -> No:
    st = caminho.lstat()
    if stat.S_ISDIR(st.st_mode):
        no = No(nome, caminho, T_DIR, st.st_mode & 0o7777, int(st.st_mtime))
        for filho in sorted(caminho.iterdir(), key=lambda p: p.name):
            try:
                fst = filho.lstat()
            except OSError:
                continue
            if not (stat.S_ISDIR(fst.st_mode) or stat.S_ISREG(fst.st_mode)
                    or stat.S_ISLNK(fst.st_mode)):
                continue  # fifo/socket/dispositivo ficam de fora
            no.filhos.append(_varrer(filho, filho.name))
        return no
    if stat.S_ISLNK(st.st_mode):
        return No(nome, caminho, T_SYMLINK, 0o777, int(st.st_mtime),
                  alvo=os.readlink(caminho))
    if stat.S_ISREG(st.st_mode):
        return No(nome, caminho, T_REG, st.st_mode & 0o7777, int(st.st_mtime),
                  tamanho=st.st_size)
    raise ValueError(f"tipo não suportado: {caminho}")


def _numerar(no: No, contador: list[int]) -> None:
    contador[0] += 1
    no.numero = contador[0]
    for filho in no.filhos:
        _numerar(filho, contador)


# ------------------------------------------------------------------ montagem

class Montador:
    def __init__(self, arquivo) -> None:
        self.esc = Escritor(arquivo)
        self.inodes = TabelaMeta()
        self.dirs = TabelaMeta()
        self.fragmentos: list[tuple[int, int]] = []
        self.pendente = bytearray()
        self.entradas = 0

    # -- dados
    def _reservar_fragmento(self) -> int:
        """Garante que existe uma entrada para o fragmento que vai receber dados."""
        self.fragmentos.append((0, 0))
        return len(self.fragmentos) - 1

    def _fechar_fragmento(self) -> None:
        """Grava o fragmento pendente e fecha a entrada na tabela.

        Só é chamado no fim da montagem (ou quando o pendente enche), porque o
        fragmento é compartilhado: vários arquivos pequenos moram no mesmo
        bloco comprimido.
        """
        if not self.pendente:
            return
        if not self.fragmentos or self.fragmentos[-1][1] != 0:
            self.fragmentos.append((0, 0))
        indice = len(self.fragmentos) - 1
        # o leitor de fragmento sempre descomprime (a entrada da tabela não
        # guarda o bit de "não comprimido"), então gravamos sempre comprimido
        corpo = zlib.compress(bytes(self.pendente), 9)
        inicio = self.esc.escrever(corpo)
        self.fragmentos[indice] = (inicio, len(corpo))
        self.pendente = bytearray()

    def _gravar_dados(self, no: No) -> None:
        if no.tipo != T_REG:
            return
        no.dados = no.caminho.read_bytes() if no.caminho.is_file() else b""
        no.tamanho = len(no.dados)
        inteiros = no.tamanho // BLOCO
        resto = no.tamanho % BLOCO
        no.blocos_dados = inteiros
        no.inicio_dados = self.esc.posicao()
        no.blocos = []
        for i in range(inteiros):
            pedaco = no.dados[i * BLOCO:(i + 1) * BLOCO]
            corpo, comprimido = _mangle(pedaco)
            self.esc.escrever(corpo)
            no.blocos.append(len(corpo) if comprimido else (len(corpo) | (1 << 24)))
        if resto:
            if len(self.pendente) + resto > BLOCO:
                self._fechar_fragmento()
            if not self.fragmentos or self.fragmentos[-1][1] != 0:
                self._reservar_fragmento()
            no.deslocamento = len(self.pendente)
            self.pendente += no.dados[inteiros * BLOCO:]
            no.fragmento = len(self.fragmentos) - 1
            # o fragmento acumula dados de vários arquivos: guardamos a
            # referência só agora, mas o bloco de dados já foi escrito
        no.dados = b""  # libera memória

    # -- diretórios
    def _escrever_listagem(self, no: No) -> None:
        filhos = no.filhos
        if not filhos:
            no.inicio_lista = 0
            no.offset_lista = 0
            no.tamanho_lista = 0
            return
        bloco, offset = self.dirs.posicao()
        no.inicio_lista, no.offset_lista = bloco, offset
        total = 0
        i = 0
        while i < len(filhos):
            if self.dirs.sobra() < 12 + 9:
                self.dirs.fechar_bloco()
            disponivel = self.dirs.sobra() - 12
            lote: list[No] = []
            gasto = 0
            while i < len(filhos) and len(lote) < MAX_ENTRADAS_CABECALHO:
                custo = 8 + min(len(filhos[i].nome.encode()), MAX_NOME)
                if gasto + custo > disponivel:
                    break
                lote.append(filhos[i])
                gasto += custo
                i += 1
            if not lote:  # cabeçalho não caberia: começa outro bloco
                self.dirs.fechar_bloco()
                continue
            base = lote[0]
            pedaco = bytearray()
            pedaco += struct.pack("<III", len(lote) - 1, base.ref >> 16, base.numero)
            for f in lote:
                nome = f.nome.encode()[:MAX_NOME]
                pedaco += struct.pack("<HhHH", f.ref & 0xFFFF, f.numero - base.numero,
                                      f.tipo, max(0, len(nome) - 1))
                pedaco += nome
            self.dirs.acrescentar(bytes(pedaco))
            total += len(pedaco)
        no.tamanho_lista = total

    # -- inodes
    def _inode(self, no: No) -> bytes:
        base = struct.pack("<HHHHII", no.tipo, no.modo, 0, 0, no.mtime, no.numero)
        if no.tipo == T_DIR:
            return base + struct.pack("<IIHHI", no.inicio_lista * META,
                                      self._nlink(no), no.tamanho_lista,
                                      no.offset_lista, 0)
        if no.tipo == T_SYMLINK:
            alvo = no.alvo.encode()
            return base + struct.pack("<II", 1, len(alvo)) + alvo
        if no.tipo == T_REG:
            blocos = b"".join(struct.pack("<I", b) for b in no.blocos)
            # tamanho é o do arquivo inteiro: o leitor tira daí quantos blocos
            # completos existem; o que sobra é lido do fragmento
            return base + struct.pack("<IIII", no.inicio_dados, no.fragmento,
                                      no.deslocamento, no.tamanho) + blocos
        raise ValueError(no.tipo)

    @staticmethod
    def _nlink(no: No) -> int:
        # 2 (o "." e o ".." do próprio diretório) + um por subdiretório
        return 2 + sum(1 for f in no.filhos if f.tipo == T_DIR)

    def _emitir(self, no: No) -> None:
        if no.tipo == T_REG:
            self._gravar_dados(no)
        for filho in no.filhos:
            self._emitir(filho)
        if no.tipo == T_DIR:
            self._escrever_listagem(no)
        no.ref = self.inodes.reservar(self._inode(no))
        no.emitido = True

    # -- fechamento
    def montar(self, raiz: No) -> dict:
        self.esc.escrever(b"\0" * 96)  # superbloco: preenchido no fim
        self._emitir(raiz)
        # os dados dos fragmentos são gravados ao lado dos arquivos, ou seja,
        # já estão no arquivo — aqui só fechamos a última entrada da tabela
        self._fechar_fragmento()

        inicio_inodes = self.esc.escrever(self.inodes.bytes())
        inicio_dirs = self.esc.escrever(self.dirs.bytes())

        # tabela de fragmentos (bloco de metadados + lista de ponteiros)
        if self.fragmentos:
            corpo = b"".join(struct.pack("<QII", ini, tam, 0)
                             for ini, tam in self.fragmentos)
            bloco = self.esc.escrever(_bloco_meta(corpo))
            inicio_frag = self.esc.escrever(_listas_ponteiros([bloco]))
            quantos = len(self.fragmentos)
        else:
            inicio_frag = 0
            quantos = 0

        # tabela de ids: tudo é root (id 0)
        bloco_id = self.esc.escrever(_bloco_meta(struct.pack("<I", 0)))
        inicio_ids = self.esc.escrever(_listas_ponteiros([bloco_id]))

        usado = self.esc.posicao()
        superbloco = struct.pack(
            "<IIIIIHHHHHHQQQQQQQQ",
            MAGIA, self._contar(raiz), int(time.time()), BLOCO, quantos,
            1,  # compression: gzip
            BLOCO_LOG, 0, 1, 4, 0,
            raiz.ref, usado,
            inicio_ids, 0xFFFFFFFFFFFFFFFF,  # id_table, xattr_id_table
            inicio_inodes, inicio_dirs,
            inicio_frag if quantos else 0xFFFFFFFFFFFFFFFF,
            0xFFFFFFFFFFFFFFFF)  # lookup (não exportável)
        self.esc.f.seek(0)
        self.esc.f.write(superbloco)
        # o kernel lê a imagem em páginas: o arquivo precisa fechar em 4096
        sobra = (-usado) % 4096
        if sobra:
            self.esc.f.seek(usado)
            self.esc.f.write(b"\0" * sobra)
        self.esc.f.flush()
        return {"bytes": usado, "inodes": self._contar(raiz),
                "fragmentos": quantos}

    @staticmethod
    def _contar(no: No) -> int:
        return 1 + sum(Montador._contar(f) for f in no.filhos)


def _ler_super(caminho: str | Path) -> tuple:
    """Os 18 campos do superbloco, para conferência e testes."""
    with open(caminho, "rb") as f:
        return struct.unpack("<IIIIIHHHHHHQQQQQQQQ", f.read(96))


def gerar(raiz: str | Path, destino: str | Path) -> dict:
    """Cria a imagem squashfs da árvore `raiz` em `destino`. Devolve um resumo."""
    raiz = Path(raiz)
    if not raiz.is_dir():
        raise NotADirectoryError(raiz)
    arvore = _varrer(raiz, "")
    _numerar(arvore, [0])
    destino = Path(destino)
    destino.parent.mkdir(parents=True, exist_ok=True)
    with open(destino, "wb") as f:
        resumo = Montador(f).montar(arvore)
    resumo["destino"] = str(destino)
    return resumo
