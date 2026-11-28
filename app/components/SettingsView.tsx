"use client";

import { useState } from "react";

interface Settings {
  catalogSize: number;
  freshDays: number;
  repeatPct: number;
  repeatFill: "when-short" | "always";
  reducedGlass: boolean;
}

interface Props {
  settings: Settings;
  timezone: string;
  onSave: (next: Settings & { timezone: string }) => Promise<void>;
  onReducedGlass: (on: boolean) => void;
  onClose: () => void;
  configured: { spotify: boolean; youtube: boolean };
}

/** Tela avançada do item 2 e do item 8 (modo desempenho). */
export function SettingsView({ settings, timezone, onSave, onReducedGlass, onClose, configured }: Props) {
  const [form, setForm] = useState<Settings>(settings);
  const [tz, setTz] = useState(timezone);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const repeatSeats = Math.floor(form.catalogSize * form.repeatPct);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  return (
    <section className="glass scroll-fina flex min-h-0 flex-1 flex-col overflow-y-auto">
      <header className="border-b border-white/8 px-4 pb-3 pt-4 sm:px-5">
        <p className="meta uppercase tracking-[0.14em]">perfil · ajustes</p>
        <h1 className="display text-[26px]">onde o catálogo é decidido</h1>
      </header>

      <div className="grid gap-4 p-4 sm:p-5">
        <div className="glass glass-lite p-4">
          <h2 className="mb-3 text-[14px] font-semibold">catálogo</h2>

          <label className="mb-1 flex items-center justify-between text-[13px]">
            <span>tamanho do catálogo</span>
            <span className="meta tabular">{form.catalogSize}</span>
          </label>
          <input
            type="range"
            min={10}
            max={150}
            step={5}
            value={form.catalogSize}
            onChange={(e) => set("catalogSize", Number(e.target.value))}
            className="mb-4 w-full"
          />

          <label className="mb-1 flex items-center justify-between text-[13px]">
            <span>“não mostrada há mais de N dias” volta como inédita</span>
            <span className="meta tabular">{form.freshDays} dias</span>
          </label>
          <input
            type="range"
            min={1}
            max={60}
            value={form.freshDays}
            onChange={(e) => set("freshDays", Number(e.target.value))}
            className="mb-4 w-full"
          />

          <label className="mb-1 flex items-center justify-between text-[13px]">
            <span>cota de repetição do dia</span>
            <span className="meta tabular">
              {Math.round(form.repeatPct * 100)}% · {repeatSeats} vagas
            </span>
          </label>
          <input
            type="range"
            min={0.05}
            max={0.25}
            step={0.01}
            value={form.repeatPct}
            onChange={(e) => set("repeatPct", Number(e.target.value))}
            className="mb-3 w-full"
          />
          <p className="meta mb-4 text-[11px] leading-relaxed">
            a spec pede 10–15%. Acima disso a repetição passa a competir com inéditas.
          </p>

          <div className="mb-1 text-[13px]">como preencher a repetição</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="chip px-3 text-[12px]"
              data-active={form.repeatFill === "when-short"}
              onClick={() => set("repeatFill", "when-short")}
            >
              só quando falta música
            </button>
            <button
              type="button"
              className="chip px-3 text-[12px]"
              data-active={form.repeatFill === "always"}
              onClick={() => set("repeatFill", "always")}
            >
              sempre (bate a cota de 85–90% inéditas)
            </button>
          </div>
        </div>

        <div className="glass glass-lite p-4">
          <h2 className="mb-3 text-[14px] font-semibold">desempenho e visual</h2>
          <label className="flex items-center justify-between gap-3 text-[13px]">
            <span>
              modo desempenho
              <span className="meta mt-0.5 block text-[11px]">
                tira o blur das linhas e cards; header e player continuam de vidro
              </span>
            </span>
            <input
              type="checkbox"
              checked={form.reducedGlass}
              onChange={(e) => {
                set("reducedGlass", e.target.checked);
                onReducedGlass(e.target.checked);
              }}
              className="h-5 w-9 cursor-pointer appearance-none rounded-full bg-white/15 transition checked:bg-white/70"
            />
          </label>
        </div>

        <div className="glass glass-lite p-4">
          <h2 className="mb-2 text-[14px] font-semibold">fuso e virada do dia</h2>
          <input
            value={tz}
            onChange={(e) => setTz(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-[13px] outline-none focus:border-white/25"
            aria-label="Fuso horário IANA"
          />
          <p className="meta mt-2 text-[11px] leading-relaxed">
            o catálogo vira à meia-noite neste fuso. No Linux, o cron roda{" "}
            <code>npm run rotate</code>; hospedado, é o Vercel Cron.
          </p>
        </div>

        <div className="glass glass-lite p-4">
          <h2 className="mb-2 text-[14px] font-semibold">fontes</h2>
          <p className="meta text-[12px]">
            Spotify: {configured.spotify ? "chave configurada" : "sem chave (usa demo)"}
            <br />
            YouTube: {configured.youtube ? "chave configurada" : "sem chave (usa demo)"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              try {
                await onSave({ ...form, timezone: tz });
                setSaved(true);
                setTimeout(() => setSaved(false), 2500);
              } finally {
                setSaving(false);
              }
            }}
            className="btn-accent tap px-5 text-[13px]"
          >
            {saving ? "salvando…" : saved ? "salvo" : "salvar"}
          </button>
          <button type="button" onClick={onClose} className="tap rounded-full px-4 text-[13px] text-white/65">
            voltar
          </button>
        </div>
      </div>
    </section>
  );
}
