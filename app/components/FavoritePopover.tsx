"use client";

import { useState } from "react";

import { Star } from "./icons";

const OPTIONS = [1, 2, 3, 7, 14];

interface Props {
  title: string;
  current: number;
  onConfirm: (days: number) => void;
  onClose: () => void;
}

/** O "seletinho" do item 4: repetir a cada N dias, padrão 3. */
export function FavoritePopover({ title, current, onConfirm, onClose }: Props) {
  const [days, setDays] = useState(current || 3);
  const [custom, setCustom] = useState(false);

  return (
    <div
      role="dialog"
      aria-label={`Intervalo de repetição de ${title}`}
      className="glass fixed left-1/2 top-1/2 z-50 w-[min(92vw,380px)] -translate-x-1/2 -translate-y-1/2 p-5"
    >
      <div className="mb-1 flex items-center gap-2 text-[15px] font-semibold">
        <span style={{ color: "rgb(var(--accent-2))" }}>
          <Star filled size={17} />
        </span>
        Favoritar
      </div>
      <p className="meta mb-4 line-clamp-2 leading-relaxed">{title}</p>

      <p className="mb-2 text-[13px] opacity-80">Repetir a cada</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            className="chip tap px-3 text-[13px]"
            data-active={!custom && days === option}
            onClick={() => {
              setDays(option);
              setCustom(false);
            }}
          >
            {option} {option === 1 ? "dia" : "dias"}
          </button>
        ))}
        <button
          type="button"
          className="chip tap px-3 text-[13px]"
          data-active={custom}
          onClick={() => setCustom(true)}
        >
          outro
        </button>
      </div>

      {custom && (
        <div className="mb-4 flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={365}
            value={days}
            onChange={(e) => setDays(Math.max(1, Math.min(365, Number(e.target.value) || 1)))}
            className="w-24 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[14px] outline-none focus:border-white/25"
            aria-label="Dias entre repetições"
          />
          <span className="meta">dias (1 a 365)</span>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="tap rounded-full px-4 text-[13px] text-white/70 hover:text-white"
        >
          cancelar
        </button>
        <button
          type="button"
          onClick={() => onConfirm(days)}
          className="btn-accent tap px-5 text-[13px]"
        >
          favoritar
        </button>
      </div>
    </div>
  );
}
