/** Ícones desenhados em SVG (sem dependência): traço fino, 1.6, casam com o vidro. */
type P = { size?: number; className?: string };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none" as const,
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const Play = ({ size = 20 }: P) => (
  <svg {...base(size)} fill="currentColor" stroke="none">
    <path d="M8 5.5v13l11-6.5z" />
  </svg>
);

export const Pause = ({ size = 20 }: P) => (
  <svg {...base(size)} fill="currentColor" stroke="none">
    <rect x="7" y="5" width="3.6" height="14" rx="1.2" />
    <rect x="13.4" y="5" width="3.6" height="14" rx="1.2" />
  </svg>
);

export const Prev = ({ size = 18 }: P) => (
  <svg {...base(size)} fill="currentColor" stroke="none">
    <path d="M7 5h2.2v14H7z" />
    <path d="M19 5.6v12.8L9.4 12z" />
  </svg>
);

export const Next = ({ size = 18 }: P) => (
  <svg {...base(size)} fill="currentColor" stroke="none">
    <path d="M14.8 5H17v14h-2.2z" />
    <path d="M5 5.6v12.8L14.6 12z" />
  </svg>
);

export const Shuffle = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M4 7h3.2l9 10H20" />
    <path d="M4 17h3.2l9-10H20" />
    <path d="M17.5 4.5 20 7l-2.5 2.5" />
    <path d="M17.5 14.5 20 17l-2.5 2.5" />
  </svg>
);

export const Repeat = ({ size = 18, on = false }: P & { on?: boolean }) => (
  <svg {...base(size)} className={on ? "opacity-100" : "opacity-70"}>
    <path d="M17 3.5 20 6.5l-3 3" />
    <path d="M20 6.5H8a4 4 0 0 0-4 4v1" />
    <path d="M7 20.5 4 17.5l3-3" />
    <path d="M4 17.5h12a4 4 0 0 0 4-4v-1" />
  </svg>
);

export const Star = ({ size = 18, filled = false }: P & { filled?: boolean }) => (
  <svg {...base(size)} fill={filled ? "currentColor" : "none"}>
    <path d="m12 3.6 2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.9 1-5.9L3.5 9.8l5.9-.8z" />
  </svg>
);

export const Volume = ({ size = 18, level = 0.7 }: P & { level?: number }) => (
  <svg {...base(size)}>
    <path d="M4 9.5h3L11 6v12l-4-3.5H4z" />
    {level > 0 && <path d="M14.5 9a4 4 0 0 1 0 6" />}
    {level > 0.5 && <path d="M17 6.8a7 7 0 0 1 0 10.4" />}
    {level === 0 && <path d="m15 9.5 4 5m0-5-4 5" />}
  </svg>
);

export const Search = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </svg>
);

export const Plus = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const X = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);

export const Home = ({ size = 20 }: P) => (
  <svg {...base(size)}>
    <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />
  </svg>
);

export const List = ({ size = 20 }: P) => (
  <svg {...base(size)}>
    <path d="M4 7h16M4 12h16M4 17h10" />
  </svg>
);

export const Heart = ({ size = 20 }: P) => (
  <svg {...base(size)}>
    <path d="M12 20s-7-4.4-7-9.2A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7 2.8C19 15.6 12 20 12 20z" />
  </svg>
);

export const User = ({ size = 20 }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M5 20c1.2-3.6 3.8-5.4 7-5.4s5.8 1.8 7 5.4" />
  </svg>
);

export const Download = ({ size = 17 }: P) => (
  <svg {...base(size)}>
    <path d="M12 4v10m0 0 3.5-3.5M12 14l-3.5-3.5" />
    <path d="M5 17.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1.5" />
  </svg>
);

export const Gear = ({ size = 18 }: P) => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v2.2M12 18.8V21M4.2 7.5l1.9 1.1M17.9 15.4l1.9 1.1M4.2 16.5l1.9-1.1M17.9 8.6l1.9-1.1" />
  </svg>
);

export const Check = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
);

export const Chevron = ({ size = 16 }: P) => (
  <svg {...base(size)}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);
