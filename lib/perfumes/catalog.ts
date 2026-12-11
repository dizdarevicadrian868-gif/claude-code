import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { PerfumeRow } from "./normalize";
import localData from "@/data/perfumes.json";

export type Perfume = PerfumeRow & { id: number | string };

export const hasSupabase = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/**
 * Reads the catalogue. Without Supabase keys (local demo) it falls back to data/perfumes.json,
 * which `npm run seed` writes from perfumes.csv.
 */
/** Catalogue from Supabase, cached on the server for an hour (tag: "perfumes"). */
const loadFromDb = unstable_cache(async (): Promise<Perfume[]> => {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  // PostgREST returns at most 1000 rows per request, so read in pages.
  const PAGE = 1000;
  const all: Perfume[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("perfumes")
      .select("*")
      .lte("public_from", new Date().toISOString())
      .order("popularity", { ascending: false })
      .order("slug")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`Could not load perfumes: ${error.message}`);
    all.push(...(data as Perfume[]));
    if (!data || data.length < PAGE) break;
  }
  return all;
}, ["perfumes-v1"], { revalidate: 3600, tags: ["perfumes"] });

export const getPerfumes = cache(async function getPerfumes(): Promise<Perfume[]> {
  if (!hasSupabase()) return (localData as PerfumeRow[]).map((p) => ({ ...p, id: p.slug }));
  return loadFromDb();
});
