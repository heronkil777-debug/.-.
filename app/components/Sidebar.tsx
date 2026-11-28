"use client";

import { Gear, Heart, Home, List, User } from "./icons";

export type Page = "inicio" | "catalogo" | "favoritos" | "perfil";

interface Props {
  page: Page;
  onChange: (page: Page) => void;
  favCount: number;
  variant: "side" | "bottom";
}

const ITEMS: { id: Page; label: string; icon: (p: { size?: number }) => React.ReactElement }[] = [
  { id: "inicio", label: "Início", icon: Home },
  { id: "catalogo", label: "Catálogo", icon: List },
  { id: "favoritos", label: "Favoritos", icon: Heart },
  { id: "perfil", label: "Perfil", icon: User },
];

export function Sidebar({ page, onChange, favCount, variant }: Props) {
  if (variant === "bottom") {
    return (
      <nav
        className="glass fixed inset-x-0 z-30 flex items-stretch justify-around rounded-none border-x-0 border-b-0"
        style={{ bottom: 0, height: 64, backdropFilter: "blur(24px) saturate(170%)" }}
        aria-label="Navegação"
      >
        {ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className="tap relative flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px]"
            style={{ color: page === id ? "rgb(var(--accent-1))" : "rgba(255,255,255,0.55)" }}
            aria-current={page === id ? "page" : undefined}
          >
            <Icon size={20} />
            {label}
            {id === "favoritos" && favCount > 0 && (
              <span
                className="tabular absolute right-[22%] top-1.5 rounded-full px-1 text-[9px] font-bold"
                style={{ background: "rgb(var(--accent-2))", color: "#0a0a10" }}
              >
                {favCount}
              </span>
            )}
          </button>
        ))}
      </nav>
    );
  }

  return (
    <aside
      className="glass flex w-[212px] shrink-0 flex-col gap-1 p-3"
      style={{ height: "calc(100vh - 24px)" }}
    >
      <div className="mb-4 px-2 pt-2">
        <p className="display text-[19px] leading-none">Vitrine</p>
        <p className="meta mt-1 text-[11px]">catálogo musical diário</p>
      </div>

      {ITEMS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13.5px] transition"
          style={{
            background: page === id ? "rgba(var(--accent-1), 0.14)" : "transparent",
            color: page === id ? "#fff" : "rgba(255,255,255,0.62)",
            border: page === id ? "1px solid rgba(var(--accent-1), 0.32)" : "1px solid transparent",
          }}
          aria-current={page === id ? "page" : undefined}
        >
          <Icon size={18} />
          <span className="flex-1">{label}</span>
          {id === "favoritos" && favCount > 0 && (
            <span className="meta tabular text-[11px]">{favCount}</span>
          )}
        </button>
      ))}

      <div className="mt-auto px-2 pb-1">
        <p className="meta text-[10.5px] leading-relaxed">
          o catálogo vira à meia-noite
          <br />
          no seu fuso
        </p>
        <a
          href="/api/settings"
          className="mt-2 flex items-center gap-1.5 text-[11px] text-white/45 hover:text-white/80"
        >
          <Gear size={14} /> ajustes
        </a>
      </div>
    </aside>
  );
}
