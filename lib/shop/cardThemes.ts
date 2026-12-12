/**
 * Colours for each card design. Used by the Shop preview (React) and by the share-card image
 * (/api/scent-card, next/og), so both look the same. Noir is the original card.
 */
export type CardTheme = {
  /** Outer page behind the card. */
  page: string;
  /** Card face. */
  face: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  accentSoft: string;
  track: string;
  rule: string;
  /** Glow behind the bottle (alpha suffix added by the renderer). */
  halo: string | null;
  /** Dark text on a light card. */
  light: boolean;
};

export const CARD_THEMES: Record<string, CardTheme> = {
  noir: {
    page: "#09090B",
    face: "radial-gradient(110% 60% at 30% 0%, #221b12 0%, #0F0E11 55%, #0B0B0E 100%)",
    border: "rgba(201,169,110,0.45)",
    text: "#F3EEE4",
    muted: "#A7A29A",
    accent: "#C9A96E",
    accentSoft: "#E3CFA3",
    track: "rgba(255,255,255,0.1)",
    rule: "rgba(201,169,110,0.3)",
    halo: null,
    light: false,
  },
  ivory: {
    page: "#EDE4D3",
    face: "linear-gradient(165deg, #FBF6EC 0%, #F3EADA 55%, #E9DCC3 100%)",
    border: "rgba(176,137,74,0.75)",
    text: "#1F1A13",
    muted: "#6F6555",
    accent: "#A8823F",
    accentSoft: "#8A6A33",
    track: "rgba(31,26,19,0.12)",
    rule: "rgba(168,130,63,0.45)",
    halo: "#E7C27E",
    light: true,
  },
  "velvet-rose": {
    page: "#14070D",
    face: "radial-gradient(110% 65% at 30% 0%, #5A2238 0%, #3A1426 50%, #1E0A14 100%)",
    border: "rgba(231,179,163,0.55)",
    text: "#F8E9EC",
    muted: "#C9A6AE",
    accent: "#E7B3A3",
    accentSoft: "#F3CDBF",
    track: "rgba(255,255,255,0.12)",
    rule: "rgba(231,179,163,0.35)",
    halo: "#E79AB0",
    light: false,
  },
  emerald: {
    page: "#040D09",
    face: "radial-gradient(110% 65% at 30% 0%, #1C4A37 0%, #0E3326 50%, #06150F 100%)",
    border: "rgba(201,169,110,0.55)",
    text: "#EEF3EA",
    muted: "#A3B5A6",
    accent: "#C9A96E",
    accentSoft: "#E3CFA3",
    track: "rgba(255,255,255,0.12)",
    rule: "rgba(201,169,110,0.35)",
    halo: "#6FC79A",
    light: false,
  },
  midnight: {
    page: "#050813",
    face: "radial-gradient(110% 65% at 30% 0%, #1E3263 0%, #111F45 50%, #070C1D 100%)",
    border: "rgba(141,180,255,0.55)",
    text: "#EDF2FF",
    muted: "#A7B5D6",
    accent: "#8DB4FF",
    accentSoft: "#C3D6FF",
    track: "rgba(255,255,255,0.12)",
    rule: "rgba(141,180,255,0.35)",
    halo: "#6C97F0",
    light: false,
  },
  "gold-foil": {
    page: "#1A140A",
    face: "linear-gradient(135deg, #F6E7BF 0%, #D9B771 28%, #F1DCA6 52%, #C29A55 78%, #EBD39A 100%)",
    border: "rgba(120,90,40,0.7)",
    text: "#1B150C",
    muted: "#4E3E22",
    accent: "#5A4420",
    accentSoft: "#3D2E15",
    track: "rgba(27,21,12,0.16)",
    rule: "rgba(90,68,32,0.45)",
    halo: "#FFF3D0",
    light: true,
  },
};

export const cardTheme = (id: string | null | undefined): CardTheme => CARD_THEMES[id ?? "noir"] ?? CARD_THEMES.noir;
