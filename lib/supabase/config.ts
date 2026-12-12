// Values pasted into a hosting dashboard can pick up invisible characters
// (spaces, line breaks, zero-width or "smart" characters). Those break the
// browser's fetch headers, so keep only the characters these values can hold.
const cleanUrl = (v: string | undefined) => (v ?? "").replace(/[^\x21-\x7e]/g, "").replace(/\/+$/, "");
export const cleanKey = (v: string | undefined) => (v ?? "").replace(/[^A-Za-z0-9._-]/g, "");

export const SUPABASE_URL = cleanUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
export const SUPABASE_ANON_KEY = cleanKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
/** False in local demo mode (no keys in .env.local): sign-in and saving are disabled. */
export const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
