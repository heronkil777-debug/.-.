// Ponte de dados com a nuvem.
//
// O desenho: o navegador continua sendo a cópia rápida (abre instantâneo,
// funciona offline, e o áudio nunca sobe se ele não quiser). A nuvem é o
// cofre: é ela que sobrevive a limpar o navegador, trocar de celular ou o
// Safari apagar os dados do site.
//
// A conversa com o Supabase SEMPRE passa pelo servidor do Next (rotas em
// app/api), nunca do navegador: a chave de serviço não pode existir no
// cliente, e assim o login é validado em um lugar só.

"use client";

import type { AudioSalvo, VozSalva } from "./banco";

const PREFIXO = "/api";

export type EstadoNuvem = {
  online: boolean;
  motivo?: string;
};

async function pedir<T>(
  caminho: string,
  opcoes: RequestInit = {},
): Promise<{ ok: true; dados: T } | { ok: false; motivo: string }> {
  try {
    const r = await fetch(PREFIXO + caminho, {
      ...opcoes,
      headers: { "content-type": "application/json", ...(opcoes.headers ?? {}) },
      credentials: "same-origin",
    });
    if (r.status === 401) return { ok: false, motivo: "sem-sessao" };
    if (!r.ok) {
      const t = await r.text();
      return { ok: false, motivo: t || `http ${r.status}` };
    }
    return { ok: true, dados: (await r.json()) as T };
  } catch (e) {
    return { ok: false, motivo: e instanceof Error ? e.message : "sem-rede" };
  }
}

/** A nuvem está configurada e respondendo? */
export async function situacao(): Promise<EstadoNuvem> {
  const r = await pedir<{ configurada: boolean; logado: boolean; faltaSenha: boolean }>(
    "/situacao",
  );
  if (!r.ok) return { online: false, motivo: r.motivo };
  if (!r.dados.configurada) return { online: false, motivo: "não configurada" };
  return { online: true };
}

// ---------------- login ----------------

export async function faltaCriarSenha(): Promise<boolean> {
  const r = await pedir<{ faltaSenha: boolean }>("/situacao");
  return r.ok ? r.dados.faltaSenha : false;
}

export async function login(senha: string) {
  return pedir<{ ok: true; recuperacao?: string }>("/entrar", {
    method: "POST",
    body: JSON.stringify({ senha }),
  });
}

export async function criarSenha(senha: string) {
  return pedir<{ ok: true; recuperacao: string }>("/criar-senha", {
    method: "POST",
    body: JSON.stringify({ senha }),
  });
}

export async function recuperar(senhaNova: string, codigo: string) {
  return pedir<{ ok: true; recuperacao: string }>("/recuperar", {
    method: "POST",
    body: JSON.stringify({ senhaNova, codigo }),
  });
}

export async function sair() {
  return pedir<{ ok: true }>("/sair", { method: "POST" });
}

export async function sessaoValida(): Promise<boolean> {
  const r = await pedir<{ logado: boolean }>("/sessao");
  return r.ok ? r.dados.logado : false;
}

// ---------------- vozes ----------------

export async function listarVozes() {
  return pedir<{ vozes: VozSalva[] }>("/vozes");
}

export async function salvarVoz(v: VozSalva) {
  return pedir<{ ok: true }>("/vozes", { method: "POST", body: JSON.stringify(v) });
}

export async function apagarVoz(id: string) {
  return pedir<{ ok: true }>(`/vozes?id=${encodeURIComponent(id)}`, { method: "DELETE" });
}

// ---------------- áudios ----------------

export type AudioLeve = Omit<AudioSalvo, "wav"> & {
  /** URL temporária do MP3 no cofre; ausente quando só existe no aparelho */
  url?: string;
  temWav?: boolean;
};

export async function listarAudios() {
  return pedir<{ audios: AudioLeve[] }>("/audios");
}

/** Sobe o MP3 e registra a linha. O WAV fica só no aparelho. */
export async function subirAudio(
  meta: Omit<AudioSalvo, "wav">,
  mp3: Blob,
): Promise<{ ok: true; url: string } | { ok: false; motivo: string }> {
  try {
    const form = new FormData();
    form.append("mp3", mp3, `${meta.id}.mp3`);
    form.append("meta", JSON.stringify(meta));
    const r = await fetch(`${PREFIXO}/audios`, {
      method: "POST",
      body: form,
      credentials: "same-origin",
    });
    if (!r.ok) return { ok: false, motivo: (await r.text()) || `http ${r.status}` };
    const dados = (await r.json()) as { url: string };
    return { ok: true, url: dados.url };
  } catch (e) {
    return { ok: false, motivo: e instanceof Error ? e.message : "sem-rede" };
  }
}

export async function baixarMp3(id: string) {
  return pedir<{ url: string }>(`/audios/${encodeURIComponent(id)}`);
}

export async function apagarAudio(id: string) {
  return pedir<{ ok: true }>(`/audios/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function restaurarAudio(id: string) {
  return pedir<{ ok: true }>(`/audios/${encodeURIComponent(id)}`, { method: "PATCH" });
}

export async function apagarDefinitivo(id: string) {
  return pedir<{ ok: true }>(`/audios/${encodeURIComponent(id)}?definitivo=1`, {
    method: "DELETE",
  });
}

// ---------------- configurações ----------------

export async function lerConfig(chave: string) {
  return pedir<{ valor: string | null }>(`/config?chave=${encodeURIComponent(chave)}`);
}

export async function salvarConfig(chave: string, valor: string) {
  return pedir<{ ok: true }>("/config", {
    method: "POST",
    body: JSON.stringify({ chave, valor }),
  });
}
