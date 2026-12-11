"use client";
import { useState } from "react";

/** Shares the public profile link (native share sheet, or copies it). */
export function ShareProfile({ username }: { username: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${location.origin}/u/${encodeURIComponent(username)}`;
    try {
      if (navigator.share) return await navigator.share({ title: `${username} on Scent Crown`, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* cancelled */
    }
  }
  return (
    <button
      onClick={share}
      className="relative grid h-11 w-11 place-items-center rounded-full border border-white/12 bg-ink-2/60 text-ivory"
      aria-label={copied ? "Link copied" : "Share profile"}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
      </svg>
      {copied && <span className="absolute -bottom-6 right-0 whitespace-nowrap text-[10px] text-gold">Copied</span>}
    </button>
  );
}
