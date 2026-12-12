import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, cleanKey, supabaseConfigured } from "./config";

/** Supabase client acting as the signed-in user (RLS applies). Null in demo mode. */
export async function supabaseServer() {
  if (!supabaseConfigured) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: the middleware refreshes the session instead.
        }
      },
    },
  });
}

/** Service-role client. Bypasses RLS: server-only, use for admin tasks (account deletion, webhooks). */
export function supabaseAdmin() {
  const key = cleanKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!SUPABASE_URL || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function getSessionUser() {
  const db = await supabaseServer();
  if (!db) return { db: null, user: null } as const;
  const { data } = await db.auth.getUser();
  return { db, user: data.user } as const;
}
