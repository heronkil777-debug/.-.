// Motor de voz: roda inteiro no navegador.
//
// Duas famílias:
//  - kokoro (kokoro-js): melhor qualidade, modelo ~90 MB (q8), 3 vozes PT
//  - piper (vits-web):   qualidade menor, modelos por voz ~30-63 MB
//
// Nada aqui chama servidor nosso: o download vai direto do CDN para o aparelho
// de quem usa. Isso mantém o custo em zero e o áudio nunca sai do navegador.

"use client";

import type { Ajustes, VozBase } from "./vozes";
import { acharTimbre, acharVoz } from "./vozes";

export type Progresso = (texto: string, pct: number) => void;

let kokoroCache: any = null;
let piperCache: Map<string, any> = new Map();

/** Carrega o Kokoro. Primeira vez baixa ~90 MB — as outras usam cache do navegador. */
async function carregarKokoro(avisar: Progresso) {
  if (kokoroCache) return kokoroCache;
  avisar("Carregando motor (primeira vez baixa o modelo)...", 5);
  const { KokoroTTS } = await import("kokoro-js");
  avisar("Baixando o modelo de voz...", 20);
  kokoroCache = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
    dtype: "q8",
    progress_callback: (p: any) => {
      if (p?.progress != null) avisar("Baixando o modelo...", 20 + Math.round(p.progress * 0.6));
    },
  });
  avisar("Motor pronto.", 100);
  return kokoroCache;
}

async function carregarPiper(vozId: string, avisar: Progresso) {
  const tts = await import("@diffusionstudio/vits-web");
  if (!piperCache.has(vozId)) {
    avisar(`Baixando a voz ${vozId}...`, 10);
    const tem = await tts.stored();
    if (!(tem as string[]).includes(vozId)) {
      await tts.download(vozId as any, (p: any) => {
        const pct = p?.total ? Math.round((p.loaded / p.total) * 100) : 50;
        avisar(`Baixando a voz... ${pct}%`, pct);
      });
    }
    avisar("Voz pronta.", 100);
  }
  return tts;
}

/** Pede a fala crua para o motor certo. Devolve samples mono em float32. */
async function falarBruto(
  texto: string,
  voz: VozBase,
  velocidade: number,
  avisar: Progresso,
): Promise<{ amostras: Float32Array; taxa: number }> {
  if (voz.familia === "kokoro") {
    const tts = await carregarKokoro(avisar);
    const audio = await tts.generate(texto, { voice: voz.id as any, speed: velocidade });
    // kokoro devolve Audio cru; pega o buffer float32
    const dados = audio.audio as Float32Array;
    return { amostras: dados, taxa: audio.sampling_rate ?? 24000 };
  }

  const tts = await carregarPiper(voz.id, avisar);
  const wav = await tts.predict({ text: texto, voiceId: voz.id as any });
  const buf = wav instanceof Blob ? await wav.arrayBuffer() : wav;
  const { amostras, taxa } = decodificarWav(buf as ArrayBuffer);
  return { amostras, taxa };
}

/** Lê um WAV PCM 16 bits mono/estéreo e devolve float32 mono. */
export function decodificarWav(buf: ArrayBuffer | Uint8Array): {
  amostras: Float32Array;
  taxa: number;
} {
  const view = new DataView(buf instanceof Uint8Array ? buf.buffer : buf);
  const taxa = view.getUint32(24, true);
  const canais = view.getUint16(22, true);
  let offset = 12;
  let dadosOffset = 44;
  let bits = 16;

  // varre os chunks até achar "data"
  while (offset < view.byteLength - 8) {
    const id = String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3),
    );
    const tam = view.getUint32(offset + 4, true);
    if (id === "data") {
      dadosOffset = offset + 8;
      break;
    }
    if (id === "fmt ") bits = view.getUint16(offset + 8 + 14, true);
    offset += 8 + tam + (tam % 2);
  }

  const nAmostras = Math.floor((view.byteLength - dadosOffset) / (bits / 8) / canais);
  const saida = new Float32Array(nAmostras);
  for (let i = 0; i < nAmostras; i++) {
    let soma = 0;
    for (let c = 0; c < canais; c++) {
      const pos = dadosOffset + (i * canais + c) * (bits / 8);
      soma += bits === 16 ? view.getInt16(pos, true) / 32768 : view.getInt8(pos) / 128;
    }
    saida[i] = soma / canais;
  }
  return { amostras: saida, taxa };
}

/** Reamostra por interpolação linear. Suficiente para fala. */
export function reamostrar(a: Float32Array, de: number, para: number): Float32Array {
  if (de === para) return a;
  const razao = para / de;
  const n = Math.round(a.length * razao);
  const saida = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const pos = i / razao;
    const i0 = Math.floor(pos);
    const i1 = Math.min(i0 + 1, a.length - 1);
    const frac = pos - i0;
    saida[i] = a[i0] * (1 - frac) + a[i1] * frac;
  }
  return saida;
}

/**
 * Muda o tom sem mudar a duração — reamostra e depois corrige o tempo.
 * Abordagem simples (resample + esticão linear) e boa o bastante para fala.
 */
function mudarTom(a: Float32Array, semitons: number): Float32Array {
  if (semitons === 0) return a;
  const fator = Math.pow(2, semitons / 12);
  const comprimido = reamostrar(a, 1, 1 / fator);
  return reamostrar(comprimido, 1, fator);
}

/** Respiração sintetizada: ruído filtrado com envelope natural. */
export function gerarRespiracao(
  taxa: number,
  duracao = 0.55,
  amp = 0.075,
  semente = 7,
): Float32Array {
  const n = Math.round(taxa * duracao);
  const saida = new Float32Array(n);
  // ruído com média móvel (passa-baixa) para soar ar, não chiado
  let acc = 0;
  const rnd = mulberry32(semente);
  for (let i = 0; i < n; i++) {
    const r = (rnd() - 0.5) * 2;
    acc = acc * 0.75 + r * 0.25;
    const t = i / n;
    const env = t < 0.22 ? Math.pow(t / 0.22, 1.7) : Math.exp(-(t - 0.22) / 0.42);
    saida[i] = acc * env * amp;
  }
  return saida;
}

function mulberry32(s: number) {
  return function () {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function silencio(taxa: number, segundos: number): Float32Array {
  return new Float32Array(Math.max(0, Math.round(taxa * segundos)));
}

function juntar(partes: Float32Array[]): Float32Array {
  const total = partes.reduce((s, p) => s + p.length, 0);
  const saida = new Float32Array(total);
  let pos = 0;
  for (const p of partes) {
    saida.set(p, pos);
    pos += p.length;
  }
  return saida;
}

/** Normaliza o pico para o volume de rádio, com teto em -1 dBFS. */
export function normalizar(a: Float32Array, alvo = 0.89): Float32Array {
  let pico = 0;
  for (let i = 0; i < a.length; i++) pico = Math.max(pico, Math.abs(a[i]));
  if (pico === 0) return a;
  const ganho = alvo / pico;
  const saida = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) saida[i] = a[i] * ganho;
  return saida;
}

/** Divide o texto em frases, respeitando parágrafos. */
export function dividirTexto(texto: string): { paragrafos: string[][] } {
  const blocos = texto
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const paragrafos = blocos.map((b) => {
    const frases = b
      .split(/(?<=[.!?…:;])\s+/)
      .map((f) => f.trim())
      .filter(Boolean);
    return frases.length ? frases : [b];
  });

  return { paragrafos };
}

/**
 * Gera o áudio completo: quebra em frases, sintetiza uma por uma, insere pausas
 * e respiração nos pontos certos, aplica tom e normaliza.
 */
export async function gerarAudio(
  texto: string,
  ajustes: Ajustes,
  avisar: Progresso,
  umProgresso: (pct: number, feito: number, total: number) => void = () => {},
): Promise<{ wav: Blob; duracao: number; taxa: number }> {
  const voz = acharVoz(ajustes.vozId);
  if (!voz) throw new Error("Voz não encontrada.");

  const timbre = acharTimbre(ajustes.timbreId);
  const semitons = timbre.tom + ajustes.tom;
  const velocidade = Math.min(1.4, Math.max(0.6, timbre.velocidade * ajustes.velocidade));

  const { paragrafos } = dividirTexto(texto);
  const totalFrases = paragrafos.reduce((s, p) => s + p.length, 0);
  if (!totalFrases) throw new Error("O texto está vazio.");

  const pedacos: Float32Array[] = [];
  let taxaFinal = 24000;
  let contador = 0;
  let desdeRespiracao = 0;

  for (let ip = 0; ip < paragrafos.length; ip++) {
    const frases = paragrafos[ip];

    for (let i = 0; i < frases.length; i++) {
      const frase = frases[i];
      const { amostras, taxa } = await falarBruto(frase, voz, velocidade, avisar);
      taxaFinal = taxa;

      let trecho = semitons !== 0 ? mudarTom(amostras, semitons) : amostras;

      // respiração antes da frase, quando já andou o suficiente
      if (ajustes.respiracaoCada > 0 && contador > 0 && desdeRespiracao >= ajustes.respiracaoCada) {
        pedacos.push(gerarRespiracao(taxa, 0.5, 0.06, contador * 31));
        desdeRespiracao = 0;
      }

      pedacos.push(trecho);

      // suspiro na primeira pausa de parágrafo
      if (ajustes.suspiro && i === frases.length - 1 && ip === 0) {
        pedacos.push(silencio(taxa, 0.1));
        pedacos.push(gerarRespiracao(taxa, 0.85, 0.11, 991));
      }

      // pausa: fim de parágrafo é maior que fim de frase
      const fimDeParagrafo = i === frases.length - 1;
      const pausa = fimDeParagrafo ? ajustes.pausaParagrafo : ajustes.pausaFrase;
      if (pausa > 0) pedacos.push(silencio(taxa, pausa));

      contador++;
      desdeRespiracao++;
      umProgresso(Math.round((contador / totalFrases) * 100), contador, totalFrases);
    }
  }

  let audio = juntar(pedacos);
  if (ajustes.normalizar) audio = normalizar(audio, 0.89);

  const wav = codificarWav(audio, taxaFinal);
  return { wav, duracao: audio.length / taxaFinal, taxa: taxaFinal };
}

/** Empacota float32 mono em WAV PCM 16 bits. */
export function codificarWav(a: Float32Array, taxa: number): Blob {
  const n = a.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);

  const txt = (pos: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(pos + i, s.charCodeAt(i));
  };

  txt(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  txt(8, "WAVE");
  txt(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, taxa, true);
  v.setUint32(28, taxa * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  txt(36, "data");
  v.setUint32(40, n * 2, true);

  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, a[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}

export { wavParaMp3 } from "./mp3";
