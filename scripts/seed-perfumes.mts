/**
 * Builds the perfume catalogue and (optionally) upserts it into Supabase.
 *
 *   npm run seed
 *
 * Sources, in priority order:
 *   1. perfumes.csv (your own list: prices, rarity, Dupe-info). Wins on duplicates.
 *   2. fra_cleaned.csv: the TOP_N most-rated perfumes, with retail prices from
 *      data/prices/top4000-price-matches.json where a strict match was found.
 *   3. data/sample-perfumes.csv, only when neither file above exists.
 *
 * Always writes data/perfumes.json (used by demo mode). Upserts into Supabase only when
 * NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import Papa from "papaparse";
import { createClient } from "@supabase/supabase-js";
import { normalizeRecord, parsePrice, rarityFromPrice, slugify, type PerfumeRow } from "../lib/perfumes/normalize";
import { fraToRow, type PriceMatch } from "../lib/perfumes/fra";

const TOP_N = 4000;
const PRICES = "data/prices/top4000-price-matches.json";
const RETAIL = "data/prices/scentprice-retail-2026-12-11.json";

function readCsv(file: string, encoding: BufferEncoding = "utf8") {
  const text = readFileSync(file, encoding).replace(/^﻿/, "");
  const head = text.slice(0, text.indexOf("\n"));
  const delimiter = head.split(";").length > head.split(",").length ? ";" : ",";
  return Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true, delimiter }).data;
}

const bySlug = new Map<string, PerfumeRow>();
const counts = { own: 0, dataset: 0, sample: 0, duplicate: 0, skipped: 0 };

const GENDER_WORD = { feminine: "for Women", masculine: "for Men", unisex: "Unisex" } as const;

function add(row: PerfumeRow | null, source: keyof typeof counts) {
  if (!row) return void counts.skipped++;
  const clash = bySlug.get(row.slug);
  // Same name, different marketed gender (e.g. a men's and a women's version): keep both, labelled.
  if (clash && clash.gender !== row.gender && !/\b(women|men|unisex)\b/i.test(row.name)) {
    row = { ...row, name: `${row.name} ${GENDER_WORD[row.gender]}` };
    row.slug = slugify(`${row.house} ${row.name}`);
  }
  if (bySlug.has(row.slug)) return void counts.duplicate++;
  bySlug.set(row.slug, row);
  counts[source]++;
}

const hasOwn = existsSync("perfumes.csv");
const hasFra = existsSync("fra_cleaned.csv");

if (hasOwn) for (const rec of readCsv("perfumes.csv")) add(normalizeRecord(rec), "own");

if (hasFra) {
  const matches: PriceMatch[] = existsSync(PRICES) ? JSON.parse(readFileSync(PRICES, "utf8")) : [];
  const matchBy = new Map(matches.map((m) => [`${m.fra_brand}/${m.fra_perfume}`, m]));
  // Proper-cased brand and perfume names from the retail data, for matched perfumes.
  const retail: { slug: string; brand: string; name: string }[] = existsSync(RETAIL) ? JSON.parse(readFileSync(RETAIL, "utf8")).items : [];
  const retailBySlug = new Map(retail.map((r) => [r.slug, r]));
  const names = new Map<string, { brand: string; name: string }>();
  for (const m of matches as (PriceMatch & { sp_slug: string | null })[]) {
    const r = m.sp_slug ? retailBySlug.get(m.sp_slug) : undefined;
    if (r) names.set(`${m.fra_brand}/${m.fra_perfume}`, { brand: r.brand, name: r.name });
  }
  // fra_cleaned.csv is Latin-1 encoded.
  const rows = readCsv("fra_cleaned.csv", "latin1").sort((a, b) => (Number(b["Rating Count"]) || 0) - (Number(a["Rating Count"]) || 0));
  for (const rec of rows.slice(0, TOP_N)) {
    const key = `${rec["Brand"]}/${rec["Perfume"]}`;
    add(fraToRow(rec, matchBy.get(key), names), "dataset");
  }
}

if (!hasOwn && !hasFra) {
  for (const rec of readCsv("data/sample-perfumes.csv")) {
    const row = normalizeRecord(rec);
    add(row && { ...row, source: "sample" }, "sample");
  }
}

// Curated list (data/curated-perfumes.csv): 50 popular perfumes with approximate US retail
// prices from public guides. A row with a Slug that already exists only fills in a missing price;
// verified ScentPrice prices are kept. A row without a match is added as a new perfume, with a
// popularity that puts it in the battle pool (these are well-known, much-worn perfumes).
const CURATED = "data/curated-perfumes.csv";
const CURATED_BASIS = "Approx. US retail (GQ, Men's Journal, Robb Report, Forbes, Blade Concept, Sensabeauty)";
const CURATED_POPULARITY = 5000;
if (existsSync(CURATED)) {
  let priced = 0;
  let added = 0;
  for (const rec of readCsv(CURATED)) {
    const existing = rec.Slug ? bySlug.get(rec.Slug.trim()) : undefined;
    const price = parsePrice(rec["Pris USD (ca.)"]);
    if (existing) {
      if (existing.price_usd == null && price != null) {
        existing.price_usd = price;
        existing.rarity = rarityFromPrice(price);
        existing.chest_eligible = true;
        existing.price_basis = CURATED_BASIS;
        existing.is_estimated = true;
        priced++;
      }
      continue;
    }
    if (rec.Slug?.trim()) console.warn(`Curated: slug not found, adding as new: ${rec.Slug}`);
    const row = normalizeRecord({ ...rec, Prisgrunnlag: CURATED_BASIS });
    if (!row || bySlug.has(row.slug)) continue;
    bySlug.set(row.slug, { ...row, popularity: CURATED_POPULARITY, is_estimated: true });
    added++;
  }
  console.log(`Curated list: ${priced} prices filled in, ${added} perfumes added.`);
}

// Licensed images (data/perfume-images.csv): only rows with a file path, a license and a credit are used.
if (existsSync("data/perfume-images.csv")) {
  let applied = 0;
  for (const img of readCsv("data/perfume-images.csv")) {
    const row = bySlug.get(img.slug);
    const path = (img.Bilde ?? "").trim();
    if (!row || !path || !img.Bildelisens?.trim() || !img.Bildekreditt?.trim()) continue;
    if (!existsSync(`public${path}`)) { console.warn(`Missing image file: public${path}`); continue; }
    row.image_url = path;
    row.image_license = img.Bildelisens.trim();
    row.image_credit = img.Bildekreditt.trim();
    row.image_source = (img.Kilde ?? "").trim() || null;
    applied++;
  }
  console.log(`Images: ${applied} licensed images attached.`);
}

const rows = [...bySlug.values()];
writeFileSync("data/perfumes.json", JSON.stringify(rows));

const eligible = rows.filter((r) => r.chest_eligible);
const byRarity = Object.fromEntries(["common", "rare", "epic", "legendary"].map((r) => [r, eligible.filter((x) => x.rarity === r).length]));
console.log(`Catalogue: ${rows.length} perfumes (own ${counts.own}, dataset ${counts.dataset}, sample ${counts.sample}; ${counts.duplicate} duplicates and ${counts.skipped} empty rows skipped).`);
console.log(`Chest-eligible (real price): ${eligible.length}`, byRarity);
const untagged = rows.filter((r) => r.family_tags.length === 0).length;
if (untagged) console.warn(`${untagged} perfumes have no scent tags.`);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.log("Supabase keys not set: wrote data/perfumes.json only.");
} else {
  const db = createClient(url, key, { auth: { persistSession: false } });
  for (let i = 0; i < rows.length; i += 500) {
    // elo is omitted for existing rows so re-seeding never resets battle results
    const chunk = rows.slice(i, i + 500);
    const { data: existing } = await db.from("perfumes").select("slug").in("slug", chunk.map((r) => r.slug));
    const known = new Set((existing ?? []).map((r) => r.slug));
    const payload = chunk.map(({ elo, ...rest }) => (known.has(rest.slug) ? rest : { ...rest, elo }));
    const { error } = await db.from("perfumes").upsert(payload, { onConflict: "slug" });
    if (error) { console.error(error.message); process.exit(1); }
  }
  console.log(`Upserted ${rows.length} perfumes into Supabase.`);
}
