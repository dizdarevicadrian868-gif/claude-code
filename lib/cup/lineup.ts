import { CUP } from "@/config/cup";
import { RARITIES, type Rarity } from "@/config/game";

/** The fields the lineup needs from a perfume. */
export type LineupCandidate = {
  id: number | string;
  slug: string;
  rarity: Rarity | null;
  family_tags: string[];
  popularity: number;
  elo: number;
};

/** A small, fast, deterministic random generator (mulberry32) seeded from a string. */
export function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: T[], seed: string): T[] {
  const rnd = seededRandom(seed);
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const mainFamily = (p: Pick<LineupCandidate, "family_tags">) => p.family_tags[0] ?? null;

/**
 * Picks 16 perfumes for the week, reproducibly: the same week, catalogue and history always give
 * the same lineup. Rules: at most 3 from one main scent family, at most 6 of one rarity, none
 * from the previous cups. Seeds 1–16 follow the community rating (Elo), highest first.
 * Returns the perfumes in seed order.
 */
export function pickLineup<T extends LineupCandidate>(
  perfumes: T[],
  weekStart: string,
  recentIds: Iterable<number | string>,
  rules: { poolSize: number; maxPerFamily: number; maxPerRarity: number } = CUP.lineup,
): T[] {
  const recent = new Set([...recentIds].map(String));
  const pool = perfumes
    .filter((p) => p.rarity && RARITIES.includes(p.rarity) && p.family_tags.length > 0 && !recent.has(String(p.id)))
    .sort((a, b) => b.popularity - a.popularity || a.slug.localeCompare(b.slug))
    .slice(0, rules.poolSize);

  const families = new Map<string, number>();
  const rarities = new Map<string, number>();
  const chosen: T[] = [];
  for (const p of seededShuffle(pool, `crown-cup:${weekStart}`)) {
    const fam = mainFamily(p)!;
    if ((families.get(fam) ?? 0) >= rules.maxPerFamily) continue;
    if ((rarities.get(p.rarity!) ?? 0) >= rules.maxPerRarity) continue;
    chosen.push(p);
    families.set(fam, (families.get(fam) ?? 0) + 1);
    rarities.set(p.rarity!, (rarities.get(p.rarity!) ?? 0) + 1);
    if (chosen.length === CUP.size) break;
  }
  if (chosen.length < CUP.size) throw new Error(`Only ${chosen.length} perfumes fit the Crown Cup rules`);
  return seedOrder(chosen);
}

/** Seed order: highest community rating first, then by slug so it is stable. */
export function seedOrder<T extends LineupCandidate>(list: T[]): T[] {
  return [...list].sort((a, b) => b.elo - a.elo || a.slug.localeCompare(b.slug));
}

/**
 * A manual lineup for a week (data/cup-lineups.json): exactly 16 known, different slugs in
 * seed order. Returns null, with the reason, when it can't be used.
 */
export function manualLineup<T extends LineupCandidate>(
  slugs: unknown,
  perfumes: T[],
): { lineup: T[] } | { error: string } {
  if (!Array.isArray(slugs) || slugs.length !== CUP.size) return { error: `needs exactly ${CUP.size} slugs` };
  if (new Set(slugs).size !== slugs.length) return { error: "has the same perfume twice" };
  const bySlug = new Map(perfumes.map((p) => [p.slug, p]));
  const missing = slugs.filter((s) => typeof s !== "string" || !bySlug.has(s));
  if (missing.length) return { error: `unknown slugs: ${missing.join(", ")}` };
  return { lineup: slugs.map((s) => bySlug.get(s as string)!) };
}
