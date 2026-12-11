import "server-only";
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
export async function getPerfumes(): Promise<Perfume[]> {
  if (!hasSupabase()) {
    return (localData as PerfumeRow[]).map((p) => ({ ...p, id: p.slug }));
  }
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data, error } = await db.from("perfumes").select("*").lte("public_from", new Date().toISOString()).order("name");
  if (error) throw new Error(`Could not load perfumes: ${error.message}`);
  return data as Perfume[];
}
