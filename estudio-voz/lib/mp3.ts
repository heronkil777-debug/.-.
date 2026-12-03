// Conversão para MP3 usando LAME (via lamejs), que roda no navegador.
//
// Antes disso eu tinha escrito um "encoder" caseiro: era falso. Gerava um
// arquivo .mp3 que não toca em lugar nenhum. LAME é o encoder de verdade,
// o mesmo que quase todo mundo usa.

"use client";

function paraInt16(a: Float32Array): Int16Array {
  const s = new Int16Array(a.length);
  for (let i = 0; i < a.length; i++) {
    const v = Math.max(-1, Math.min(1, a[i]));
    s[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  return s;
}

function lerWav(buf: ArrayBuffer): { amostras: Float32Array; taxa: number } {
  const v = new DataView(buf);
  const taxa = v.getUint32(24, true);
  const canais = v.getUint16(22, true);
  const bits = v.getUint16(34, true);
  let off = 12;
  let dados = 44;
  while (off < v.byteLength - 8) {
    const id = String.fromCharCode(
      v.getUint8(off),
      v.getUint8(off + 1),
      v.getUint8(off + 2),
      v.getUint8(off + 3),
    );
    const tam = v.getUint32(off + 4, true);
    if (id === "data") {
      dados = off + 8;
      break;
    }
    off += 8 + tam + (tam % 2);
  }
  const passo = (bits / 8) * canais;
  const n = Math.floor((v.byteLength - dados) / passo);
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    a[i] = v.getInt16(dados + i * passo, true) / 32768;
  }
  return { amostras: a, taxa };
}

/** Converte o WAV do estúdio em MP3 de verdade. */
export async function wavParaMp3(wav: Blob, kbps = 128): Promise<Blob> {
  const { Mp3Encoder } = await import("@breezystack/lamejs");

  const buf = await wav.arrayBuffer();
  const { amostras, taxa } = lerWav(buf);
  const pcm = paraInt16(amostras);

  const encoder = new Mp3Encoder(1, taxa, kbps);
  const blocos: Uint8Array[] = [];
  const tamanho = 1152;

  for (let i = 0; i < pcm.length; i += tamanho) {
    const bloco = pcm.subarray(i, Math.min(i + tamanho, pcm.length));
    const saida = encoder.encodeBuffer(bloco);
    if (saida.length) blocos.push(new Uint8Array(saida));
  }
  const fim = encoder.flush();
  if (fim.length) blocos.push(new Uint8Array(fim));

  return new Blob(blocos as BlobPart[], { type: "audio/mpeg" });
}
