/**
 * Imports perfumes.csv into the `perfumes` table.
 *   npm run seed                     -> reads ./perfumes.csv
 *   npm run seed -- data/other.csv   -> reads another file
 * Always writes data/perfumes.json (used by demo mode when Supabase isn't configured).
 * Upserts into Supabase only when NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import Papa from "papaparse";
import { createClient } from "@supabase/supabase-js";
import { normalizeRecord, type PerfumeRow } from "../lib/perfumes/normalize";

const file = process.argv[2] ?? (existsSync("perfumes.csv") ? "perfumes.csv" : "data/sample-perfumes.csv");
const text = readFileSync(file, "utf8").replace(/^﻿/, "");
const delimiter = text.split("\n")[0].includes(";") && !text.split("\n")[0].includes(",") ? ";" : ",";
const parsed = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true, delimiter });

const bySlug = new Map<string, PerfumeRow>();
let skipped = 0;
for (const rec of parsed.data) {
  const row = normalizeRecord(rec);
  if (!row) { skipped++; continue; }
  if (bySlug.has(row.slug)) { skipped++; continue; }
  bySlug.set(row.slug, row);
}
const rows = [...bySlug.values()];
const untagged = rows.filter((r) => r.family_tags.length === 0);

writeFileSync("data/perfumes.json", JSON.stringify(rows, null, 2));
console.log(`Read ${file}: ${rows.length} perfumes, ${skipped} skipped (empty or duplicate).`);
console.log(`Estimated prices: ${rows.filter((r) => r.is_estimated).length}`);
if (untagged.length) console.warn(`No scent tag for: ${untagged.map((r) => `${r.name} ("${r.family_raw}")`).join(", ")}`);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.log("Supabase keys not set: wrote data/perfumes.json only.");
} else {
  const db = createClient(url, key, { auth: { persistSession: false } });
  for (let i = 0; i < rows.length; i += 500) {
    // elo is left out on update so re-seeding never resets battle history
    const { error } = await db.from("perfumes").upsert(rows.slice(i, i + 500), { onConflict: "slug", ignoreDuplicates: false });
    if (error) { console.error(error.message); process.exit(1); }
  }
  console.log(`Upserted ${rows.length} perfumes into Supabase.`);
}
