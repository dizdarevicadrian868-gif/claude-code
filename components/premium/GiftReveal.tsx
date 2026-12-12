"use client";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { RevealOverlay } from "@/components/chest/ChestOpening";
import { useOverlayKeys, useRevealPlayer } from "@/components/chest/useRevealPlayer";
import { markGiftSeen } from "@/app/(tabs)/premium/actions";
import type { Reveal } from "@/app/(tabs)/chests/actions";

/**
 * Reveals the Premium welcome gift once, right after the purchase is confirmed on the server.
 * The perfume is already in the collection; this only shows it, using the chest reveal
 * without the chest (gold stripes, mist, bottle with the crown). Skip and reduced motion work
 * as in chests.
 */
export function GiftReveal({ reveal: gift }: { reveal: Reveal }) {
  const reduce = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  const { phase, reveal, skipped, play, skip, clearTimers } = useRevealPlayer({ reduce, from: "stripes" });

  useEffect(() => {
    setOpen(true);
    play(gift);
  }, [gift, play]);

  // Seen once the result is on screen, so it is not shown again on the next visit.
  useEffect(() => {
    if (phase === "done") void markGiftSeen();
  }, [phase]);

  const close = useCallback(() => {
    clearTimers();
    setOpen(false);
    void markGiftSeen();
  }, [clearTimers]);

  useOverlayKeys(open, phase, skip, close);

  if (!open) return null;
  return createPortal(
    <RevealOverlay phase={phase} reveal={reveal} skipped={skipped} reduce={reduce} onSkip={skip} variant="gift">
      <Link
        href="/profile#collection"
        className="w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-center text-sm font-medium tracking-wide text-ink"
      >
        View collection
      </Link>
      <button type="button" onClick={close} className="text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory">
        Done
      </button>
    </RevealOverlay>,
    document.body,
  );
}
