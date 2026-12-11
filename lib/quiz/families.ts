/** The ten axes a "scent DNA" is measured on. */
export const AXES = [
  "fresh", "citrus", "aquatic", "green", "floral", "fruity", "sweet", "woody", "spicy", "amber",
] as const;
export type Axis = (typeof AXES)[number];
export type Scores = Record<Axis, number>;

export const AXIS_LABEL: Record<Axis, string> = {
  fresh: "Fresh", citrus: "Citrus", aquatic: "Aquatic", green: "Green", floral: "Floral",
  fruity: "Fruity", sweet: "Sweet", woody: "Woody", spicy: "Spicy", amber: "Amber",
};

export const AXIS_COLOR: Record<Axis, string> = {
  fresh: "#9fd3c7", citrus: "#e8c547", aquatic: "#5fa8d3", green: "#8fb573", floral: "#e3a0b8",
  fruity: "#e07a6a", sweet: "#e6a57a", woody: "#a07c58", spicy: "#c2553a", amber: "#d08a3c",
};

/** How each perfume tag contributes to the axes. */
const TAG_TO_AXES: Record<string, Partial<Scores>> = {
  fresh: { fresh: 1 },
  citrus: { citrus: 1, fresh: 0.3 },
  aquatic: { aquatic: 1, fresh: 0.4 },
  green: { green: 1, fresh: 0.3 },
  floral: { floral: 1 },
  fruity: { fruity: 1, sweet: 0.2 },
  sweet: { sweet: 1 },
  vanilla: { sweet: 0.8, amber: 0.3 },
  gourmand: { sweet: 0.9, amber: 0.2 },
  woody: { woody: 1 },
  oud: { woody: 0.7, amber: 0.6 },
  leather: { woody: 0.5, amber: 0.6, spicy: 0.2 },
  smoky: { woody: 0.6, amber: 0.5 },
  spicy: { spicy: 1 },
  amber: { amber: 1, sweet: 0.2 },
  powdery: { floral: 0.6, sweet: 0.4 },
  musky: { fresh: 0.3, floral: 0.3, sweet: 0.2 },
  aromatic: { fresh: 0.5, green: 0.5, spicy: 0.2 },
};

export function emptyScores(): Scores {
  return Object.fromEntries(AXES.map((a) => [a, 0])) as Scores;
}

export function perfumeVector(tags: string[]): Scores {
  const v = emptyScores();
  for (const t of tags) for (const [a, w] of Object.entries(TAG_TO_AXES[t] ?? {})) v[a as Axis] += w!;
  return v;
}

export function cosine(a: Scores, b: Scores): number {
  let dot = 0, na = 0, nb = 0;
  for (const k of AXES) {
    dot += a[k] * b[k];
    na += a[k] ** 2;
    nb += b[k] ** 2;
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** Scales scores so the strongest axis is 100. */
export function normalize(s: Scores): Scores {
  const max = Math.max(...AXES.map((a) => s[a]), 0);
  return Object.fromEntries(AXES.map((a) => [a, max ? Math.round((s[a] / max) * 100) : 0])) as Scores;
}

export function topAxes(s: Scores, n = 3): Axis[] {
  return [...AXES].sort((a, b) => s[b] - s[a]).slice(0, n).filter((a) => s[a] > 0);
}

type Matchable = { slug: string; family_tags: string[]; elo: number; price_usd: number | null };

/** Best matches by profile similarity; Elo breaks near-ties. */
export function rankMatches<T extends Matchable>(target: Scores, perfumes: T[], n = 3, filter?: (p: T) => boolean): (T & { score: number })[] {
  return perfumes
    .filter((p) => p.family_tags.length && (!filter || filter(p)))
    .map((p) => ({ ...p, score: cosine(target, perfumeVector(p.family_tags)) }))
    .sort((a, b) => b.score - a.score || b.elo - a.elo)
    .slice(0, n);
}

const ARCHETYPES: Record<Axis, string> = {
  fresh: "The Open Window",
  citrus: "The Golden Hour",
  aquatic: "The Tide Chaser",
  green: "The Garden After Rain",
  floral: "The Rose Romantic",
  fruity: "The Orchard Muse",
  sweet: "The Velvet Indulgence",
  woody: "The Quiet Forest",
  spicy: "The Ember Spirit",
  amber: "The Midnight Amber",
};

export function archetype(s: Scores): string {
  return ARCHETYPES[topAxes(s, 1)[0] ?? "fresh"];
}

/** Compact, URL-safe encoding: ten 0-100 numbers joined by dots. */
export function encodeScores(s: Scores): string {
  return AXES.map((a) => Math.max(0, Math.min(100, Math.round(s[a])))).join(".");
}

export function decodeScores(raw: string | null | undefined): Scores | null {
  const parts = (raw ?? "").split(".").map(Number);
  if (parts.length !== AXES.length || parts.some((n) => !Number.isFinite(n) || n < 0 || n > 100)) return null;
  return Object.fromEntries(AXES.map((a, i) => [a, Math.round(parts[i])])) as Scores;
}

const ACCENT: Record<Axis, string> = {
  fresh: "lifted by fresh air",
  citrus: "brightened by citrus",
  aquatic: "cooled by sea breeze",
  green: "cut with green leaves",
  floral: "softened by florals",
  fruity: "kissed by ripe fruit",
  sweet: "rounded with sweetness",
  woody: "grounded by woods",
  spicy: "sparked with spice",
  amber: "warmed by amber",
};

/** One-line description of a profile, e.g. "Sweet and woody at full strength, warmed by amber." */
export function tagline(s: Scores): string {
  const [a, b, c] = topAxes(s, 3);
  if (!a) return "A light, open profile.";
  const lead = b ? `${AXIS_LABEL[a]} and ${AXIS_LABEL[b].toLowerCase()}` : AXIS_LABEL[a];
  const second = b ? s[b] : s[a];
  const strength = second >= 90 ? "at full strength" : second >= 60 ? "in balance" : "with a soft touch";
  return c ? `${lead} ${strength}, ${ACCENT[c]}.` : `${lead} ${strength}.`;
}
