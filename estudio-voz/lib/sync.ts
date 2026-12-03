// A fila de sincronização.
//
// Regra de ouro: a tela NUNCA espera a nuvem. Ele gera, ouve e baixa na hora;
// a subida acontece em segundo plano. Se a internet cair, fica pendente e
// sobe depois — nada se perde, nada trava.
//
// O WAV fica no aparelho (é o que ele baixa na hora). O MP3 vai para o cofre,
// porque é ele que sobrevive a limpar o navegador ou trocar de celular.

"use client";

import { banco, type AudioSalvo, type VozSalva } from "./banco";
import * as nuvem from "./nuvem";
import { wavParaMp3 } from "./mp3";

export type Situacao = {
  ligada: boolean;
  logado: boolean;
  ultimoErro?: string;
  subindo: number;
  sincronizadoEm?: string;
};

let estado: Situacao = { ligada: false, logado: false, subindo: 0 };
let rodando = false;
const ouvintes = new Set<(s: Situacao) => void>();

function avisar() {
  for (const f of ouvintes) f({ ...estado });
}

export function acompanhar(f: (s: Situacao) => void): () => void {
  ouvintes.add(f);
  f({ ...estado });
  return () => {
    ouvintes.delete(f);
  };
}

export function situacaoAtual(): Situacao {
  return { ...estado };
}

export async function iniciar(): Promise<Situacao> {
  const s = await nuvem.situacao();
  if (!s.online) {
    estado = { ligada: false, logado: false, subindo: 0, ultimoErro: s.motivo };
    avisar();
    return situacaoAtual();
  }
  const logado = await nuvem.sessaoValida();
  estado = { ...estado, ligada: true, logado, ultimoErro: undefined };
  avisar();
  if (logado) void sincronizar();
  return situacaoAtual();
}

/** Descarrega a fila: vozes primeiro, depois áudios que ainda não subiram. */
export async function sincronizar(): Promise<void> {
  if (rodando || !estado.ligada || !estado.logado) return;
  rodando = true;
  try {
    // ---- vozes: sobe as que não existem lá ----
    const remotas = await nuvem.listarVozes();
    const idsRemotos = new Set(remotas.ok ? remotas.dados.vozes.map((v) => v.id) : []);
    for (const v of banco.vozesParaSubir()) {
      if (!idsRemotos.has(v.id)) {
        const r = await nuvem.salvarVoz(v);
        if (!r.ok) throw new Error(r.motivo);
      }
    }

    // ---- áudios: sobe o MP3 dos que ainda estão só aqui ----
    const locais = banco.estado().audios.filter((a) => !a.naNuvem && a.wav);
    estado.subindo = locais.length;
    avisar();

    for (const a of locais) {
      await subirUm(a);
      estado.subindo = Math.max(0, estado.subindo - 1);
      avisar();
    }

    // ---- áudios que só existem na nuvem (outro aparelho) ----
    const lista = await nuvem.listarAudios();
    if (lista.ok) {
      for (const r of lista.dados.audios) {
        if (banco.estado().audios.some((x) => x.id === r.id)) continue;
        banco.guardarDaNuvem({
          id: r.id,
          nome: r.nome,
          vozSalvaId: r.vozSalvaId,
          vozNome: r.vozNome,
          texto: r.texto,
          wav: r.url ?? "",
          duracao: r.duracao,
          criadoEm: r.criadoEm,
          apagadoEm: r.apagadoEm,
          naNuvem: true,
        });
      }
    }

    estado = { ...estado, ultimoErro: undefined, sincronizadoEm: new Date().toISOString() };
  } catch (e) {
    estado = {
      ...estado,
      ultimoErro: e instanceof Error ? e.message : "falha ao sincronizar",
    };
  } finally {
    estado.subindo = 0;
    rodando = false;
    avisar();
  }
}

/** Converte o WAV em MP3 e sobe. Se já existe MP3 em cache, reaproveita. */
async function subirUm(a: AudioSalvo): Promise<void> {
  try {
    const wavBlob = base64ParaBlob(a.wav);
    const mp3 = await wavParaMp3(wavBlob);
    if (!mp3) throw new Error("não consegui converter para MP3");

    const { wav: _wav, ...meta } = a;
    const r = await nuvem.subirAudio(meta, mp3);
    if (r.ok) {
      banco.marcarNaNuvem(a.id, r.url);
    } else {
      throw new Error(r.motivo);
    }
  } catch (e) {
    // não marca como enviado: tenta de novo na próxima
    estado = {
      ...estado,
      ultimoErro: e instanceof Error ? e.message : "falha ao subir áudio",
    };
    avisar();
  }
}

function base64ParaBlob(base64: string): Blob {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: "audio/wav" });
}

// ---------------- ações que a tela dispara ----------------

export async function subirAgora(id: string) {
  const a = banco.estado().audios.find((x) => x.id === id);
  if (!a || a.naNuvem || !a.wav) return;
  estado.subindo = 1;
  avisar();
  await subirUm(a);
  estado.subindo = 0;
  avisar();
}

export async function apagarNaNuvem(id: string, definitivo: boolean) {
  if (!estado.ligada || !estado.logado) return;
  if (definitivo) await nuvem.apagarDefinitivo(id);
  else await nuvem.apagarAudio(id);
}

export async function restaurarNaNuvem(id: string) {
  if (!estado.ligada || !estado.logado) return;
  await nuvem.restaurarAudio(id);
}

export async function removerVozNaNuvem(id: string) {
  if (!estado.ligada || !estado.logado) return;
  await nuvem.apagarVoz(id);
}

/** Liga a escuta: qualquer mudança no banco local entra na fila. */
export function ligarFila() {
  if (typeof window === "undefined") return () => {};
  const aoMudar = () => {
    if (estado.ligada && estado.logado) void sincronizar();
  };
  window.addEventListener("estudio:fila", aoMudar);
  return () => window.removeEventListener("estudio:fila", aoMudar);
}

export function vozesLocais(): VozSalva[] {
  return banco.estado().vozes;
}
