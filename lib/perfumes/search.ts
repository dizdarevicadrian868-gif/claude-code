/** Accent- and case-insensitive text for matching ("Hermès" → "hermes"). */
export const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

type Searchable = { name: string; house: string; popularity?: number };

/**
 * Ranks perfumes for a query. Every word must appear in the name or the house.
 * Name matches beat house-only matches; a name that starts with the query ranks first;
 * ties go to the better-known perfume.
 */
export function searchPerfumes<T extends Searchable>(all: T[], query: string, limit = 20): T[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const words = q.split(" ");
  const scored: { p: T; score: number }[] = [];
  for (const p of all) {
    const name = fold(p.name);
    const house = fold(p.house);
    const both = `${name} ${house}`;
    if (!words.every((w) => both.includes(w))) continue;
    let score = 0;
    if (name === q) score += 100;
    else if (name.startsWith(q)) score += 60;
    else if (name.includes(q)) score += 40;
    else if (words.every((w) => name.includes(w))) score += 25;
    if (house === q || house.startsWith(q)) score += 20;
    scored.push({ p, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || (b.p.popularity ?? 0) - (a.p.popularity ?? 0))
    .slice(0, limit)
    .map((x) => x.p);
}

/** Escapes LIKE wildcards in user input. */
export const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);
