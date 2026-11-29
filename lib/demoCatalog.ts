import type { CatalogTrack, RotationArtist } from "./types.ts";
import { mulberry32 } from "./quota.ts";

/**
 * Provedor DEMO — dados sintéticos, determinísticos e sem rede.
 *
 * Existe por dois motivos honestos:
 *  1. a sandbox onde o app foi construído não alcança api.spotify.com nem
 *     googleapis.com, então sem isso não haveria preview nenhum;
 *  2. permite rodar a matemática e o motor de rotação de ponta a ponta sem
 *     chave de API.
 *
 * Nome, capa e áudio são fictícios. A UI marca isso na tela — "demo" nunca é
 * apresentado como catálogo real.
 */

const PREFIXES = [
  "Neon", "Vidro", "Orla", "Sombra", "Fita", "Maré", "Cobre", "Ácido",
  "Sereno", "Fresta", "Vertigem", "Cinza", "Areia", "Fio", "Ruído", "Aurora",
  "Vértice", "Néctar", "Trilha", "Papel", "Lume", "Bruma", "Duna", "Sinal",
];

const SUFFIXES = [
  "de Vidro", "no Escuro", "à Meia-Noite", "de Manhã", "em Loop", "sem Pressa",
  "de Dentro", "ao Contrário", "de Novo", "por Enquanto", "com Você", "só",
  "de Longe", "em Silêncio", "outra vez", "de Fato", "até o Fim", "no Meio",
];

export const DEMO_ARTISTS: RotationArtist[] = [
  { id: "demo-neon-lab", genres: ["synthwave", "eletrônico"], name: "Neon Lab", provider: "demo" },
  { id: "demo-vidro-fosco", genres: ["dream pop", "shoegaze"], name: "Vidro Fosco", provider: "demo" },
  { id: "demo-margem", genres: ["indie", "mpb"], name: "Margem Azul", provider: "demo" },
  { id: "demo-osso", genres: ["pós-punk", "art rock"], name: "Osso de Peixe", provider: "demo" },
  { id: "demo-rua-11", genres: ["hip hop", "boom bap"], name: "Rua 11", provider: "demo" },
  { id: "demo-clara-fim", genres: ["voz e violão", "folk"], name: "Clara Fim", provider: "demo" },
  { id: "demo-selvagem", genres: ["psych", "groove"], name: "Selvagem Sutil", provider: "demo" },
  { id: "demo-quimera", genres: ["idm", "ambiente"], name: "Quimera Digital", provider: "demo" },
  { id: "demo-lenta", genres: ["bossa", "jazz"], name: "Lenta Coreografia", provider: "demo" },
  { id: "demo-poente", genres: ["post-rock", "instrumental"], name: "Poente Elétrico", provider: "demo" },
];

/** Paletas para as capas SVG geradas — a extração de cor do app lê estas cores. */
const PALETTES: [string, string, string][] = [
  ["#7a5cff", "#ff5aa5", "#40c4ff"],
  ["#ff8a3d", "#ff3d81", "#5c7cff"],
  ["#2ee6a8", "#0fb5ff", "#7a5cff"],
  ["#ffd166", "#ff6b6b", "#845ec2"],
  ["#40c4ff", "#a0f0ff", "#5c47ff"],
  ["#ff5aa5", "#ffb347", "#7a5cff"],
  ["#9dff5a", "#3dffd0", "#1f8fff"],
  ["#ff6b6b", "#c04dff", "#2e2e8f"],
];

export function coverFor(id: string): string {
  // capa como SVG data-URI: mesma cor em qualquer máquina, sem rede
  const rand = mulberry32(hash(id));
  const [a, b, c] = PALETTES[Math.floor(rand() * PALETTES.length)];
  const angle = Math.floor(rand() * 360);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
<defs>
 <linearGradient id="g" gradientTransform="rotate(${angle} .5 .5)">
  <stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>
 </linearGradient>
 <radialGradient id="r" cx=".3" cy=".25" r=".9">
  <stop offset="0" stop-color="#ffffff" stop-opacity=".45"/><stop offset="1" stop-color="#000000" stop-opacity=".35"/>
 </radialGradient>
</defs>
<rect width="600" height="600" fill="url(#g)"/>
<rect width="600" height="600" fill="url(#r)"/>
<circle cx="${120 + rand() * 360}" cy="${120 + rand() * 360}" r="${90 + rand() * 140}" fill="#000" opacity=".22"/>
<circle cx="${120 + rand() * 360}" cy="${120 + rand() * 360}" r="${60 + rand() * 120}" fill="#fff" opacity=".12"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Discografia sintética. `size` permite simular artista com catálogo grande ou
 * minúsculo — é assim que se vê a redistribuição e a repetição acontecendo.
 */
export function demoTracksFor(artist: RotationArtist, size = 120): CatalogTrack[] {
  const rand = mulberry32(hash(artist.id));
  return Array.from({ length: size }, (_, i) => {
    const title = `${PREFIXES[Math.floor(rand() * PREFIXES.length)]} ${
      SUFFIXES[Math.floor(rand() * SUFFIXES.length)]
    }${i > 0 ? ` ${i + 1}` : ""}`;
    return {
      id: `demo:${artist.id}:${i + 1}`,
      artistId: artist.id,
      artistName: artist.name,
      title,
      album: `${PREFIXES[(i * 7) % PREFIXES.length]} (${2020 + (i % 6)})`,
      cover: coverFor(`${artist.id}:${i}`),
      durationMs: 150_000 + Math.floor(rand() * 150_000),
      uri: `demo:${artist.id}:${i + 1}`,
      previewUrl: null,
      plays: Math.floor(rand() * 4_000_000),
    };
  });
}

export function searchDemoArtists(query: string, limit = 8): RotationArtist[] {
  const q = query.trim().toLowerCase();
  if (!q) return DEMO_ARTISTS.slice(0, limit);
  return DEMO_ARTISTS.filter((a) => a.name.toLowerCase().includes(q)).slice(0, limit);
}
