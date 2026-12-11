import { RARITIES, RARITY_PRICE_FLOORS, type Rarity } from "@/config/game";
import { seedElo, slugify, type PerfumeRow, type ScentTag } from "./normalize";

/** Main accords in fra_cleaned.csv -> our English scent tags. */
const ACCORD_TAGS: Record<string, ScentTag[]> = {
  woody: ["woody"], citrus: ["citrus"], aromatic: ["aromatic"], sweet: ["sweet"], fruity: ["fruity"],
  powdery: ["powdery"], floral: ["floral"], "warm spicy": ["spicy", "amber"], "white floral": ["floral"],
  "fresh spicy": ["spicy", "fresh"], amber: ["amber"], vanilla: ["vanilla"], musky: ["musky"], green: ["green"],
  rose: ["floral"], fresh: ["fresh"], patchouli: ["woody"], leather: ["leather"], earthy: ["woody"],
  aquatic: ["aquatic"], lavender: ["aromatic"], oud: ["oud"], iris: ["powdery"], "yellow floral": ["floral"],
  "soft spicy": ["spicy"], balsamic: ["amber"], tropical: ["fruity"], violet: ["floral", "powdery"],
  ozonic: ["aquatic"], animalic: ["musky"], tuberose: ["floral"], marine: ["aquatic"], herbal: ["green", "aromatic"],
  caramel: ["gourmand"], cinnamon: ["spicy"], smoky: ["smoky"], mossy: ["green"], almond: ["gourmand"],
  tobacco: ["smoky"], coffee: ["gourmand"], cherry: ["fruity"], honey: ["sweet"], coconut: ["gourmand"],
  chocolate: ["gourmand"], cacao: ["gourmand"], rum: ["gourmand"], whiskey: ["gourmand"], nutty: ["gourmand"],
  salty: ["aquatic"], metallic: ["fresh"], "fresh pine": ["green", "woody"], citric: ["citrus"],
  "sour": ["citrus"], "beeswax": ["sweet"], "lactonic": ["sweet"], "aldehydic": ["fresh", "powdery"],
  "soapy": ["fresh"], "camphor": ["aromatic"], "mineral": ["aquatic"], "terpenic": ["green"],
};

export function accordsToTags(accords: string[]): ScentTag[] {
  const out: ScentTag[] = [];
  for (const a of accords) for (const t of ACCORD_TAGS[a.trim().toLowerCase()] ?? []) if (!out.includes(t)) out.push(t);
  return out;
}

const SMALL = new Set(["de", "du", "des", "la", "le", "les", "di", "da", "del", "of", "the", "and", "pour", "for", "by", "et", "a", "au", "aux", "en"]);
const UPPER = new Set(["edt", "edp", "ck", "dkny", "ysl", "bdk", "ex", "dsquared2", "l12", "xs", "uk", "usa", "ii", "iii", "iv", "vip"]);

/** "l-homme-de-la-nuit" -> "L'Homme de la Nuit". Best effort; matched retail names are preferred. */
export function titleFromSlug(slug: string): string {
  const parts = slug.split("-").filter(Boolean);
  const words: string[] = [];
  for (let i = 0; i < parts.length; i++) {
    const w = parts[i];
    if (/^[ldj]$/.test(w) && parts[i + 1]) {
      words.push(`${w.toUpperCase()}'${cap(parts[++i])}`);
      continue;
    }
    if (UPPER.has(w)) words.push(w.toUpperCase());
    else if (i > 0 && SMALL.has(w)) words.push(w);
    else words.push(cap(w));
  }
  return words.join(" ");
}
const cap = (w: string) => (w ? w[0].toUpperCase() + w.slice(1) : w);

export function rarityFromRealPrice(price: number): Rarity {
  let r: Rarity = "common";
  for (const k of RARITIES) if (price >= RARITY_PRICE_FLOORS[k]) r = k;
  return r;
}

export type PriceMatch = { fra_brand: string; fra_perfume: string; price_usd: number | null; sp_name: string | null };

const GENDER = { women: "feminine", men: "masculine", unisex: "unisex" } as const;

/** One fra_cleaned.csv row (+ optional matched retail price) -> catalogue row. */
export function fraToRow(rec: Record<string, string>, match: PriceMatch | undefined, retailNames: Map<string, { brand: string; name: string }>): PerfumeRow | null {
  const brandSlug = (rec["Brand"] ?? "").trim();
  const perfumeSlug = (rec["Perfume"] ?? "").trim();
  if (!brandSlug || !perfumeSlug) return null;

  const price = match?.price_usd ?? null;
  const proper = match ? retailNames.get(`${brandSlug}/${perfumeSlug}`) : undefined;
  let name = proper?.name ?? titleFromSlug(perfumeSlug);
  // Keep the concentration in the name when the dataset names it ("Sauvage Eau de Parfum"),
  // so variants stay separate perfumes.
  const conc = concentrationInSlug(perfumeSlug);
  if (proper && conc && !name.toLowerCase().includes(conc.toLowerCase())) name = `${name} ${conc}`;
  const house = proper?.brand ?? titleFromSlug(brandSlug);
  // Drop a repeated brand prefix: "Acqua Di Parma Blu Mediterraneo" -> "Blu Mediterraneo".
  if (!proper && name.toLowerCase().startsWith(house.toLowerCase() + " ") && name.length > house.length + 3) {
    name = name.slice(house.length + 1);
  }
  const accords = [1, 2, 3, 4, 5].map((i) => rec[`mainaccord${i}`] ?? "").filter(Boolean);
  const family_tags = accordsToTags(accords);
  const popularity = Number(rec["Rating Count"]) || 0;
  const rarity = price != null ? rarityFromRealPrice(price) : null;

  return {
    slug: slugify(`${house} ${name}`),
    name,
    house,
    rarity,
    chest_eligible: price != null,
    popularity,
    source: "dataset",
    price_usd: price,
    family_raw: accords.join(", "),
    family_tags,
    gender: GENDER[(rec["Gender"] ?? "").trim() as keyof typeof GENDER] ?? "unisex",
    dupe_info: null,
    price_basis: price != null ? "Retail price (ScentPrice)" : null,
    is_estimated: false,
    elo: seedElo(rarity, price, popularity),
    image_url: null,
    image_credit: null,
    image_license: null,
  };
}

const CONC_LABELS: [RegExp, string][] = [
  [/(^|-)extrait-de-parfum($|-)/, "Extrait de Parfum"],
  [/(^|-)eau-de-parfum($|-)/, "Eau de Parfum"],
  [/(^|-)eau-de-toilette($|-)/, "Eau de Toilette"],
  [/(^|-)eau-de-cologne($|-)/, "Eau de Cologne"],
  [/(^|-)parfum$/, "Parfum"],
  [/(^|-)extrait$/, "Extrait"],
];

function concentrationInSlug(slug: string): string | null {
  for (const [re, label] of CONC_LABELS) if (re.test(slug)) return label;
  return null;
}
