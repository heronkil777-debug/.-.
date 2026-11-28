export type ProviderId = "demo" | "spotify" | "youtube";

/** Um artista dentro da lista do usuário, na ordem em que foi adicionado. */
export interface RotationArtist {
  id: string;
  name: string;
  provider: ProviderId;
  /** thumbnail do provedor, quando existe */
  image?: string | null;
  /** até 2 gêneros, só para dar contexto no autocomplete */
  genres?: string[];
}

export interface CatalogTrack {
  /** id estável dentro do provider (spotify:track:… / youtube videoId / demo:…) */
  id: string;
  artistId: string;
  artistName: string;
  title: string;
  album: string;
  cover: string | null;
  durationMs: number;
  /** uri para export: spotify:track:… ou URL do YouTube */
  uri: string;
  /** preview de 30s quando o provider oferece */
  previewUrl?: string | null;
  /** view count / popularity quando o provider oferece */
  plays?: number | null;
}

export interface TrackHistory {
  trackId: string;
  artistId: string;
  /** YYYY-MM-DD no fuso do usuário; null = nunca apareceu */
  lastShown: string | null;
  timesShown: number;
  favorite: boolean;
  /** dias; padrão 3 quando favorita */
  repeatEveryDays: number;
}

export type CatalogReason =
  | "FRESH_NEVER_SHOWN"
  | "FRESH_REDISCOVERED"
  | "FAVORITE_DUE"
  | "REPEAT_DELIBERATE";

export interface CatalogEntry extends CatalogTrack {
  slot: number;
  reason: CatalogReason;
  /** dias desde a última aparição; null se nunca apareceu */
  daysSinceShown: number | null;
}

export interface ArtistShare {
  artistId: string;
  artistName: string;
  /** cota final (cresce quando absorve a sobra de outro artista) */
  quota: number;
  /** cota que a matemática do item 2 deu para este artista */
  quotaOriginal: number;
  delivered: number;
  favoriteSlots: number;
  freshSlots: number;
  repeatSlots: number;
  /** cota que o pool do artista não conseguiu cobrir */
  shortfall: number;
  /** favoritas que passaram da cota (nunca são descartadas) */
  overflow: number;
  poolSize: number;
  freshPoolSize: number;
}

export interface Catalog {
  date: string;
  createdAt: string;
  seed: number;
  entries: CatalogEntry[];
  shares: ArtistShare[];
  config: ResolvedConfig;
  diagnostics: {
    total: number;
    fresh: number;
    repeats: number;
    favorites: number;
    /** % de vagas inéditas (as duas janelas: nunca vistas + redescobertas) */
    freshPct: number;
    targetRepeats: number;
    /** vagas que não puderam ser preenchidas por falta de pool */
    unfilled: number;
    /** total passou de 75 porque favoritas não podem ser descartadas */
    overflowed: boolean;
    /** true quando o pool não permite chegar a 85% de inéditas */
    belowFreshFloor: boolean;
    overflowTracks: string[];
    notes: string[];
  };
}

export interface RotationConfig {
  catalogSize: number;
  /** "não mostrada há mais de N dias" volta a contar como inédita */
  freshDays: number;
  /** fração 0–1 de vagas que podem ser repetição deliberada (0.10–0.15) */
  repeatPct: number;
  /** when-short: só repete quando o pool inédito não fecha a cota
   *  always:    preenche a cota de repetição mesmo com inéditas sobrando */
  repeatFill: "when-short" | "always";
}

export type ResolvedConfig = RotationConfig;

export const DEFAULT_CONFIG: ResolvedConfig = {
  catalogSize: 75,
  freshDays: 14,
  repeatPct: 0.12,
  repeatFill: "when-short",
};

export interface RotationInput {
  artists: RotationArtist[];
  tracksByArtist: Record<string, CatalogTrack[]>;
  history: Record<string, TrackHistory>;
  /** data de hoje no fuso do usuário, YYYY-MM-DD */
  today: string;
  config?: Partial<RotationConfig>;
  /** muda a ordem final sem mudar o conteúdo; padrão derivado da data */
  seed?: number;
}
