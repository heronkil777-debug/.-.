// Camada de dados do Estúdio.
//
// Hoje: localStorage (um aparelho só).
// Amanhã: Supabase — as funções abaixo já têm a mesma assinatura, e o
// "trocar de motor" é mexer aqui, sem tocar em tela nenhuma.
//
// O importante: NUNCA perde. Toda escrita é atômica e há cópia de segurança
// do estado anterior antes de cada gravação.

"use client";

export type VozSalva = {
  id: string;
  nome: string;
  vozBaseId: string;
  timbreId: string;
  ajustes: {
    velocidade: number;
    tom: number;
    pausaParagrafo: number;
    pausaFrase: number;
    respiracaoCada: number;
    suspiro: boolean;
  };
  criadaEm: string;
  usadaUltimaVez?: string;
};

export type AudioSalvo = {
  id: string;
  nome: string;
  /** id da voz salva, quando houver */
  vozSalvaId?: string;
  /** nome da voz no momento da geração — o histórico tem que mostrar isso */
  vozNome: string;
  texto: string;
  /** base64 do WAV, para tocar e baixar de qualquer lugar */
  wav: string;
  duracao: number;
  criadoEm: string;
  apagadoEm?: string;
  favorito?: boolean;
  /** já subiu para a nuvem? (o MP3 é que sobe; o WAV fica no aparelho) */
  naNuvem?: boolean;
};

export type Estado = {
  versao: number;
  vozes: VozSalva[];
  audios: AudioSalvo[];
  chaveApi?: string;
  nomeUsuario?: string;
  proximoNumero: number;
};

const CHAVE = "estudio-voz:v1";
const CHAVE_BACKUP = "estudio-voz:backup";
const DIAS_LIXEIRA = 7;

const vazio: Estado = {
  versao: 1,
  vozes: [],
  audios: [],
  proximoNumero: 1,
};

function ler(): Estado {
  if (typeof window === "undefined") return vazio;
  try {
    const cru = localStorage.getItem(CHAVE);
    if (!cru) return { ...vazio };
    const e = JSON.parse(cru) as Estado;
    return {
      ...vazio,
      ...e,
      vozes: e.vozes ?? [],
      audios: e.audios ?? [],
    };
  } catch {
    // estado corrompido: tenta o backup em vez de começar do zero
    try {
      const bk = localStorage.getItem(CHAVE_BACKUP);
      if (bk) return JSON.parse(bk) as Estado;
    } catch {
      /* segue */
    }
    return { ...vazio };
  }
}

function escrever(e: Estado) {
  if (typeof window === "undefined") return;
  try {
    const atual = localStorage.getItem(CHAVE);
    if (atual) localStorage.setItem(CHAVE_BACKUP, atual);
    localStorage.setItem(CHAVE, JSON.stringify(e));
    window.dispatchEvent(new CustomEvent("estudio:mudou"));
    // a fila de sincronização escuta isto e manda o que mudou para a nuvem
    window.dispatchEvent(new CustomEvent("estudio:fila"));
  } catch (err) {
    // cota estourada: o caso mais comum é áudio demais.
    // remove os áudios mais antigos da lixeira para abrir espaço.
    const semLixo = {
      ...e,
      audios: e.audios.filter((a) => !a.apagadoEm),
    };
    try {
      localStorage.setItem(CHAVE, JSON.stringify(semLixo));
      window.dispatchEvent(new CustomEvent("estudio:limpou-lixeira"));
    } catch {
      throw new Error(
        "O armazenamento do navegador encheu. Apague áudios antigos ou baixe e remova.",
      );
    }
  }
}

/** Remove áudios com mais de 7 dias na lixeira. */
export function limparLixeiraVencida() {
  const e = ler();
  const limite = Date.now() - DIAS_LIXEIRA * 24 * 3600 * 1000;
  const antes = e.audios.length;
  e.audios = e.audios.filter((a) => {
    if (!a.apagadoEm) return true;
    return new Date(a.apagadoEm).getTime() > limite;
  });
  if (e.audios.length !== antes) escrever(e);
  return antes - e.audios.length;
}

export const banco = {
  estado: ler,

  salvarVoz(voz: Omit<VozSalva, "id" | "criadaEm">): VozSalva {
    const e = ler();
    const nova: VozSalva = {
      ...voz,
      id: `voz-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      criadaEm: new Date().toISOString(),
    };
    e.vozes = [nova, ...e.vozes];
    escrever(e);
    return nova;
  },

  renomearVoz(id: string, nome: string) {
    const e = ler();
    e.vozes = e.vozes.map((v) => (v.id === id ? { ...v, nome } : v));
    escrever(e);
  },

  atualizarVoz(id: string, dados: Partial<VozSalva>) {
    const e = ler();
    e.vozes = e.vozes.map((v) => (v.id === id ? { ...v, ...dados } : v));
    escrever(e);
  },

  apagarVoz(id: string) {
    const e = ler();
    e.vozes = e.vozes.filter((v) => v.id !== id);
    escrever(e);
  },

  salvarAudio(
    dados: Omit<AudioSalvo, "id" | "criadoEm">,
  ): AudioSalvo {
    const e = ler();
    const novo: AudioSalvo = {
      ...dados,
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      criadoEm: new Date().toISOString(),
    };
    e.audios = [novo, ...e.audios];
    e.proximoNumero = (e.proximoNumero ?? 1) + 1;
    escrever(e);
    return novo;
  },

  apagarAudio(id: string) {
    const e = ler();
    e.audios = e.audios.map((a) =>
      a.id === id ? { ...a, apagadoEm: new Date().toISOString() } : a,
    );
    escrever(e);
  },

  restaurarAudio(id: string) {
    const e = ler();
    e.audios = e.audios.map((a) => (a.id === id ? { ...a, apagadoEm: undefined } : a));
    escrever(e);
  },

  apagarDefinitivo(id: string) {
    const e = ler();
    e.audios = e.audios.filter((a) => a.id !== id);
    escrever(e);
  },

  favoritarAudio(id: string) {
    const e = ler();
    e.audios = e.audios.map((a) => (a.id === id ? { ...a, favorito: !a.favorito } : a));
    escrever(e);
  },

  renomearAudio(id: string, nome: string) {
    const e = ler();
    e.audios = e.audios.map((a) => (a.id === id ? { ...a, nome } : a));
    escrever(e);
  },

  salvarChave(chave: string) {
    const e = ler();
    e.chaveApi = chave.trim() || undefined;
    escrever(e);
  },

  proximoNumero(): number {
    return ler().proximoNumero ?? 1;
  },

  /** Marca que este áudio já existe no cofre da nuvem. */
  marcarNaNuvem(id: string, url?: string) {
    const e = ler();
    e.audios = e.audios.map((a) =>
      a.id === id ? { ...a, naNuvem: true, ...(url ? { wav: a.wav } : {}) } : a,
    );
    escrever(e);
  },

  /** Guarda o áudio que veio da nuvem (sem WAV: ele só existe lá como MP3). */
  guardarDaNuvem(a: AudioSalvo) {
    const e = ler();
    if (e.audios.some((x) => x.id === a.id)) return;
    e.audios = [a, ...e.audios];
    escrever(e);
  },

  /** Marca todas as vozes locais como "para subir" (primeira ligação da nuvem). */
  vozesParaSubir(): VozSalva[] {
    return ler().vozes;
  },

  /** Exporta tudo num JSON, para o botão de backup. */
  exportar(): string {
    return JSON.stringify(ler(), null, 2);
  },

  /** Restaura de um JSON exportado. */
  importar(json: string) {
    const e = JSON.parse(json) as Estado;
    if (!e.vozes || !e.audios) throw new Error("Arquivo não parece ser um backup do Estúdio.");
    escrever({ ...vazio, ...e });
  },
};

export const DIAS_LIXEIRA_UI = DIAS_LIXEIRA;
