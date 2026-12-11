const RESERVED = new Set(["admin", "support", "scentcrown", "moderator", "system", "null", "undefined", "me", "settings"]);

/** Returns an error message, or null if the username is fine. */
export function validateUsername(raw: string): string | null {
  const u = raw.trim();
  if (u.length < 3 || u.length > 20) return "Use 3–20 characters.";
  if (!/^[a-zA-Z0-9_.]+$/.test(u)) return "Only letters, numbers, dots and underscores.";
  if (/^[._]|[._]$/.test(u)) return "Can't start or end with a dot or underscore.";
  if (RESERVED.has(u.toLowerCase())) return "That name is reserved.";
  return null;
}
