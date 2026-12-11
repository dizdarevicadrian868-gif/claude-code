import type { BottleSpec } from "./spec";

/**
 * The six "Noir Gold" archetypes. Perfumes without a known bottle get the archetype of
 * their main scent family, varied a little per perfume so no two look identical.
 */
export const ARCHETYPES = {
  monolith: { s: "rect", w: 44, h: 74, r: 3, cap: "block", capW: 30, capH: 16, neck: 4, orn: "diamond" },
  gem: { s: "gem", w: 54, h: 64, cap: "jewel", capW: 22, capH: 20, neck: 5, orn: "facets" },
  orb: { s: "round", w: 62, h: 62, cap: "sphere", capW: 20, neck: 6, orn: "rings" },
  deco: { s: "deco", w: 52, h: 72, cap: "block", capW: 14, capH: 10, neck: 3, orn: "chevron" },
  amphora: { s: "amphora", w: 56, h: 78, cap: "dome", capW: 14, capH: 12, neck: 3, orn: "band" },
  drop: { s: "drop", w: 52, h: 66, cap: "spire", capW: 10, capH: 30, neck: 4, orn: "none" },
} satisfies Record<string, BottleSpec>;

export type Archetype = keyof typeof ARCHETYPES;

const FAMILY: [string, Archetype][] = [
  ["oud", "amphora"],
  ["leather", "monolith"],
  ["smoky", "monolith"],
  ["woody", "monolith"],
  ["aquatic", "drop"],
  ["musky", "drop"],
  ["floral", "gem"],
  ["powdery", "gem"],
  ["fruity", "gem"],
  ["fresh", "orb"],
  ["citrus", "orb"],
  ["green", "orb"],
  ["aromatic", "orb"],
  ["amber", "deco"],
  ["vanilla", "deco"],
  ["gourmand", "deco"],
  ["sweet", "deco"],
  ["spicy", "deco"],
];

export function archetypeFor(tags: string[]): Archetype {
  for (const t of tags) {
    const hit = FAMILY.find(([f]) => f === t);
    if (hit) return hit[1];
  }
  return "monolith";
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const ORN_ALT: Record<Archetype, BottleSpec["orn"][]> = {
  monolith: ["diamond", "band", "chevron"],
  gem: ["facets", "diamond"],
  orb: ["rings", "band", "none"],
  deco: ["chevron", "band", "diamond"],
  amphora: ["band", "rings"],
  drop: ["none", "rings"],
};

const CAP_ALT: Record<Archetype, BottleSpec["cap"][]> = {
  monolith: ["block", "low", "faceted"],
  gem: ["jewel", "faceted"],
  orb: ["sphere", "dome"],
  deco: ["block", "faceted", "tall"],
  amphora: ["dome", "sphere", "block"],
  drop: ["spire", "sphere"],
};

/** The archetype for a perfume's family, with small per-perfume variations. */
export function noirBottle(seed: string, tags: string[]): BottleSpec {
  const kind = archetypeFor(tags);
  const base: BottleSpec = ARCHETYPES[kind];
  const h = hash(seed);
  const pick = <T,>(xs: T[], shift: number) => xs[(h >>> shift) % xs.length];
  const vary = (v: number, shift: number, amount: number) => Math.round(v * (1 - amount + (((h >>> shift) & 255) / 255) * amount * 2));
  return {
    ...base,
    w: vary(base.w, 0, 0.1),
    h: vary(base.h, 8, 0.07),
    capW: base.capW && vary(base.capW, 16, 0.15),
    capH: base.capH && vary(base.capH, 20, 0.15),
    cap: pick(CAP_ALT[kind], 24),
    orn: pick(ORN_ALT[kind], 28),
  };
}
