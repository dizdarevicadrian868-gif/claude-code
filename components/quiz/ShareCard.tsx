"use client";
import { useState } from "react";
import Link from "next/link";
import { shopItem } from "@/config/shop";

type Format = "square" | "story";

export function ShareCard({
  encoded,
  best,
  design = null,
}: {
  encoded: string;
  best?: { slug: string; score: number } | null;
  /** The card design the player wears (from the Shop). Null or "noir" is the free default. */
  design?: string | null;
}) {
  const [format, setFormat] = useState<Format>("square");
  const [busy, setBusy] = useState(false);
  const qs = new URLSearchParams({ d: encoded, f: format, ...(best ? { m: best.slug, p: String(Math.round(best.score * 100)) } : {}),
    ...(design && design !== "noir" ? { t: design } : {}),
  });
  const designName = shopItem(design)?.name ?? "Noir";
  const url = `/api/scent-card?${qs}`;

  async function share() {
    setBusy(true);
    try {
      const blob = await (await fetch(url)).blob();
      const file = new File([blob], `scent-dna-${format}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "My scent DNA" });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch {
      // User cancelled the share sheet: nothing to do.
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-12 text-left">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="display text-2xl">Share your card</h2>
        <Link href="/shop#cards" className="text-[11px] text-mist underline-offset-4 hover:text-gold hover:underline">
          Design: <span className="text-gold">{designName}</span>
        </Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Card format">
        {(
          [
            ["square", "Post · 1:1"],
            ["story", "Story · 9:16"],
          ] as const
        ).map(([f, label]) => (
          <button
            key={f}
            role="radio"
            aria-checked={format === f}
            onClick={() => setFormat(f)}
            className={`rounded-full border py-2 text-xs ${format === f ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-mist"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={`mx-auto mt-4 overflow-hidden rounded-2xl ${format === "square" ? "aspect-square w-full" : "aspect-[9/16] w-3/4"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={`Preview of your scent DNA card, ${designName} design`} className="h-full w-full object-cover" />
      </div>
      <button onClick={share} disabled={busy} className="mt-4 w-full rounded-full bg-gold py-3.5 text-sm font-medium text-ink disabled:opacity-50">
        {busy ? "Preparing…" : "Share or save image"}
      </button>
    </div>
  );
}
