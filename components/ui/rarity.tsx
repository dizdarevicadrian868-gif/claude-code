import type { Rarity } from "@/config/game";

export const RARITY_META: Record<Rarity, { label: string; color: string; glow: string }> = {
  common: { label: "Common", color: "var(--color-common)", glow: "rgba(196,200,207,0.35)" },
  rare: { label: "Rare", color: "var(--color-rare)", glow: "rgba(79,127,217,0.45)" },
  epic: { label: "Epic", color: "var(--color-epic)", glow: "rgba(155,107,214,0.5)" },
  legendary: { label: "Legendary", color: "var(--color-legendary)", glow: "rgba(217,180,90,0.6)" },
};

/** Each rarity has its own shape so it never relies on color alone. */
export function RarityIcon({ rarity, size = 12 }: { rarity: Rarity; size?: number }) {
  const c = RARITY_META[rarity].color;
  const common = { width: size, height: size, viewBox: "0 0 16 16", "aria-hidden": true } as const;
  switch (rarity) {
    case "common":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="4.5" fill="none" stroke={c} strokeWidth="1.5" />
        </svg>
      );
    case "rare":
      return (
        <svg {...common}>
          <path d="M8 1.5 14 8l-6 6.5L2 8z" fill={c} />
        </svg>
      );
    case "epic":
      return (
        <svg {...common}>
          <path d="M8 1 9.8 6.2H15l-4.2 3.1 1.6 5.2L8 11.4l-4.4 3.1 1.6-5.2L1 6.2h5.2z" fill={c} />
        </svg>
      );
    case "legendary":
      return (
        <svg {...common}>
          <path d="M1.5 12.5 2.5 4l3.6 3.4L8 2l1.9 5.4L13.5 4l1 8.5z" fill={c} />
          <rect x="2" y="13" width="12" height="1.6" rx=".6" fill={c} />
        </svg>
      );
  }
}

/** Neutral look for perfumes without a reliable price (no rarity, not in chests). */
export const UNRATED_META = { label: "Unrated", color: "var(--color-smoke)", glow: "rgba(109,106,101,0.25)" };

export function rarityMeta(rarity: Rarity | null) {
  return rarity ? RARITY_META[rarity] : UNRATED_META;
}

export function RarityBadge({ rarity, className = "" }: { rarity: Rarity | null; className?: string }) {
  if (!rarity) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border border-white/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.18em] text-smoke ${className}`}
        title="No verified price yet, so no rarity"
      >
        <svg width="10" height="10" viewBox="0 0 16 16" aria-hidden>
          <path d="M4 8h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        Unrated
      </span>
    );
  }
  const m = RARITY_META[rarity];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.18em] ${
        rarity === "legendary" ? "shimmer" : ""
      } ${className}`}
      style={{ color: m.color, borderColor: `color-mix(in srgb, ${m.color} 45%, transparent)` }}
    >
      <RarityIcon rarity={rarity} size={10} />
      {m.label}
    </span>
  );
}
