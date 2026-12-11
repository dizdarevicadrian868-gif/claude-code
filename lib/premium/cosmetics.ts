/** Premium cosmetics. Purely visual. Values match the checks in migration 0009. */
export const FRAMES = [
  { id: "gold", label: "Gold", color: "#C9A96E" },
  { id: "silver", label: "Silver", color: "#C4C8CF" },
  { id: "sapphire", label: "Sapphire", color: "#4F7FD9" },
  { id: "amethyst", label: "Amethyst", color: "#9B6BD6" },
] as const;

export const THEMES = [
  { id: "noir", label: "Noir", gradient: "linear-gradient(160deg, #1a1a21, #0b0b0e)" },
  { id: "champagne", label: "Champagne", gradient: "linear-gradient(160deg, rgba(227,207,163,0.22), rgba(11,11,14,0) 70%)" },
  { id: "midnight", label: "Midnight", gradient: "linear-gradient(160deg, rgba(79,127,217,0.22), rgba(11,11,14,0) 70%)" },
] as const;

export const frameColor = (id: string | null) => FRAMES.find((f) => f.id === id)?.color ?? null;
export const themeGradient = (id: string | null) => THEMES.find((t) => t.id === id)?.gradient ?? null;
