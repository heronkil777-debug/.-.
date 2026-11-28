"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Catalog, CatalogEntry } from "../../lib/types.ts";

/**
 * Player.
 *
 * Duas saídas, escolhidas por faixa:
 *  - faixa do Spotify com preview → <audio> de 30 s (funciona sem Premium e
 *    sem login, é o que a API entrega publicamente)
 *  - faixa do Spotify sem preview → pede ao usuário o embed oficial (a UI mostra)
 *  - faixa do YouTube → iframe oficial
 *  - faixa demo → áudio sintético gerado no navegador, só para o visual e o
 *    relógio funcionarem; não é música de verdade e está marcado como tal
 *
 * O tempo exibido vem do elemento real; quando é embed (iframe), mostramos a
 * barra como "no controle do player oficial" em vez de inventar progresso.
 */

export type PlaybackMode = "audio" | "preview" | "youtube" | "embed" | "idle";

export interface PlayerState {
  index: number;
  playing: boolean;
  mode: PlaybackMode;
  currentMs: number;
  durationMs: number;
  shuffle: boolean;
  repeat: boolean;
  volume: number;
  shuffleOrder: number[];
}

interface Options {
  catalog: Catalog | null;
}

function isYouTube(uri: string) {
  return uri.startsWith("https://youtu.be/") || uri.includes("youtube.com/watch");
}

function isSpotify(uri: string) {
  return uri.startsWith("spotify:track:");
}

/** Gera um buffer de "música" para o modo demo (sem rede, sem arquivo). */
function demoBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  // três senoides com envelope lento + ruído filtrado: parece "ambiente", não música
  for (let i = 0; i < length; i += 1) {
    const t = i / rate;
    const env = 0.5 + 0.5 * Math.sin((2 * Math.PI * t) / 12);
    data[i] =
      0.16 * env * Math.sin(2 * Math.PI * 110 * t) +
      0.10 * Math.sin(2 * Math.PI * 164.81 * t + 1.2) +
      0.06 * Math.sin(2 * Math.PI * 220 * t + 2.4) +
      0.012 * (Math.random() * 2 - 1);
  }
  return buffer;
}

export function usePlayer({ catalog }: Options) {
  const [state, setState] = useState<PlayerState>({
    index: 0,
    playing: false,
    mode: "idle",
    currentMs: 0,
    durationMs: 0,
    shuffle: false,
    repeat: false,
    volume: 0.7,
    shuffleOrder: [],
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const startedAt = useRef(0);
  const offsetMs = useRef(0);
  const rafRef = useRef<number | null>(null);

  const entries = catalog?.entries ?? [];
  const current: CatalogEntry | null = entries[state.index] ?? null;

  // ------------------------------------------------ ordem do shuffle ----
  useEffect(() => {
    if (!catalog) return;
    const order = catalog.entries.map((_, i) => i);
    if (state.shuffle) {
      for (let i = order.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }
    setState((s) => ({ ...s, shuffleOrder: order, index: s.shuffle ? order[0] : s.index }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog, state.shuffle]);

  const stopAll = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
      } catch {
        /* já parado */
      }
      sourceRef.current = null;
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  const clearDemo = useCallback(() => {
    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
      } catch {
        /* noop */
      }
      sourceRef.current = null;
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  }, []);

  const playDemo = useCallback(
    (entry: CatalogEntry, fromMs = 0) => {
      clearDemo();
      const ctx = ctxRef.current ?? new AudioContext();
      ctxRef.current = ctx;
      void ctx.resume();
      const durationSec = Math.max(30, Math.min(420, entry.durationMs / 1000));
      const buffer = demoBuffer(ctx, durationSec);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = state.volume;
      src.connect(gain).connect(ctx.destination);

      const start = ctx.currentTime - fromMs / 1000;
      src.start(0, Math.min(fromMs / 1000, durationSec - 0.05));
      sourceRef.current = src;
      startedAt.current = start;

      const tick = () => {
        const now = (ctxRef.current!.currentTime - startedAt.current) * 1000;
        setState((s) => ({ ...s, currentMs: Math.min(now, entry.durationMs) }));
        if (now >= entry.durationMs) {
          advance();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.volume, clearDemo],
  );

  const playAudioUrl = useCallback(
    (url: string, entry: CatalogEntry) => {
      stopAll();
      const audio = new Audio(url);
      audio.volume = state.volume;
      audio.crossOrigin = "anonymous";
      audioRef.current = audio;
      audio.addEventListener("timeupdate", () => {
        setState((s) => ({ ...s, currentMs: audio.currentTime * 1000 }));
      });
      audio.addEventListener("loadedmetadata", () => {
        setState((s) => ({
          ...s,
          durationMs: Number.isFinite(audio.duration) ? audio.duration * 1000 : entry.durationMs,
        }));
      });
      audio.addEventListener("ended", () => advance());
      void audio.play().catch(() => setState((s) => ({ ...s, playing: false })));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stopAll, state.volume],
  );

  const start = useCallback(
    (entry: CatalogEntry | null, fromMs = 0) => {
      if (!entry) return;
      if (entry.previewUrl) {
        setState((s) => ({ ...s, mode: "preview", durationMs: entry.durationMs, currentMs: 0, playing: true }));
        playAudioUrl(entry.previewUrl, entry);
        return;
      }
      if (isYouTube(entry.uri)) {
        stopAll();
        setState((s) => ({ ...s, mode: "youtube", playing: true, currentMs: 0, durationMs: entry.durationMs }));
        return;
      }
      if (isSpotify(entry.uri)) {
        // sem preview e sem Premium: quem toca é o embed oficial
        stopAll();
        setState((s) => ({ ...s, mode: "embed", playing: true, currentMs: 0, durationMs: entry.durationMs }));
        return;
      }
      setState((s) => ({ ...s, mode: "audio", durationMs: entry.durationMs, currentMs: fromMs, playing: true }));
      playDemo(entry, fromMs);
    },
    [playAudioUrl, playDemo, stopAll],
  );

  const advance = useCallback(() => {
    setState((s) => {
      if (!catalog) return s;
      const order = s.shuffleOrder.length > 0 ? s.shuffleOrder : catalog.entries.map((_, i) => i);
      const pos = order.indexOf(s.index);
      const nextPos = pos + 1;
      if (nextPos >= order.length) {
        if (!s.repeat) return { ...s, index: order[0], playing: false, currentMs: 0 };
        return { ...s, index: order[0], currentMs: 0 };
      }
      return { ...s, index: order[nextPos], currentMs: 0 };
    });
    // reinicia a faixa nova depois que o índice mudou
    setTimeout(() => {
      setState((s) => {
        const entry = catalog?.entries[s.index];
        if (entry && s.playing) start(entry);
        return s;
      });
    }, 0);
  }, [catalog, start]);

  const toggle = useCallback(() => {
    setState((s) => {
      if (s.playing) {
        if (audioRef.current) audioRef.current.pause();
        if (ctxRef.current && sourceRef.current) {
          offsetMs.current = (ctxRef.current.currentTime - startedAt.current) * 1000;
          clearDemo();
        }
        return { ...s, playing: false };
      }
      const entry = catalog?.entries[s.index];
      if (entry) start(entry, offsetMs.current);
      return { ...s, playing: true };
    });
  }, [catalog, start, clearDemo]);

  const jump = useCallback(
    (delta: number) => {
      if (!catalog) return;
      setState((s) => {
        const order = s.shuffleOrder.length > 0 ? s.shuffleOrder : catalog.entries.map((_, i) => i);
        const pos = order.indexOf(s.index);
        const nextPos = (pos + delta + order.length) % order.length;
        return { ...s, index: order[nextPos], currentMs: 0 };
      });
      setTimeout(() => {
        setState((s) => {
          const entry = catalog?.entries[s.index];
          if (entry && s.playing) start(entry);
          return s;
        });
      }, 0);
    },
    [catalog, start],
  );

  const select = useCallback(
    (index: number) => {
      setState((s) => ({ ...s, index, currentMs: 0 }));
      setTimeout(() => {
        setState((s) => {
          const entry = catalog?.entries[s.index];
          if (entry) start(entry);
          return { ...s, playing: true };
        });
      }, 0);
    },
    [catalog, start],
  );

  const seek = useCallback(
    (ms: number) => {
      const entry = catalog?.entries[state.index];
      if (!entry) return;
      if (audioRef.current) {
        audioRef.current.currentTime = ms / 1000;
        setState((s) => ({ ...s, currentMs: ms }));
        return;
      }
      if (state.mode === "audio") {
        offsetMs.current = ms;
        if (state.playing) playDemo(entry, ms);
        else setState((s) => ({ ...s, currentMs: ms }));
      }
    },
    [catalog, state.index, state.mode, state.playing, playDemo],
  );

  const setVolume = useCallback((volume: number) => {
    if (audioRef.current) audioRef.current.volume = volume;
    setState((s) => ({ ...s, volume }));
  }, []);

  const toggleShuffle = useCallback(() => {
    setState((s) => ({ ...s, shuffle: !s.shuffle }));
  }, []);

  const toggleRepeat = useCallback(() => {
    setState((s) => ({ ...s, repeat: !s.repeat }));
  }, []);

  // limpa ao desmontar
  useEffect(() => () => stopAll(), [stopAll]);

  const progress = useMemo(
    () => (state.durationMs > 0 ? Math.min(1, state.currentMs / state.durationMs) : 0),
    [state.currentMs, state.durationMs],
  );

  return {
    state,
    current,
    progress,
    handlers: { toggle, jump, select, seek, setVolume, toggleShuffle, toggleRepeat, start },
  };
}
