"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CHEST_TIMINGS, REDUCED_TIMING, phaseStarts, type Phase } from "./chestTimeline";
import type { Reveal } from "@/app/(tabs)/chests/actions";

/**
 * The reveal state machine shared by chest openings and the Premium welcome gift.
 * The result is always decided before play() is called; this only paces the reveal.
 *   from "shaking": idle → shaking → opening → stripes → mist → reveal → done   (chests)
 *   from "stripes": idle → stripes → mist → reveal → done                        (welcome gift)
 * Reduced motion: stripes (a calm glow) → done, under one second.
 */
export function useRevealPlayer({ reduce, from }: { reduce: boolean; from: "shaking" | "stripes" }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [skipped, setSkipped] = useState(false);
  const timers = useRef<number[]>([]);
  const skipWanted = useRef(false);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  useEffect(
    () => () => {
      clearTimers();
      try {
        navigator.vibrate?.(0);
      } catch {}
    },
    [clearTimers],
  );

  const play = useCallback(
    (r: Reveal) => {
      clearTimers();
      setReveal(r);
      setSkipped(false);
      if (skipWanted.current) {
        setSkipped(true);
        setPhase("done");
        return;
      }
      if (reduce) {
        setPhase("stripes");
        timers.current.push(window.setTimeout(() => setPhase("done"), REDUCED_TIMING.glow));
        return;
      }
      for (const [p, at] of phaseStarts(CHEST_TIMINGS[r.rarity], from)) {
        if (at === 0) setPhase(p);
        else timers.current.push(window.setTimeout(() => setPhase(p), at));
      }
      if (from === "shaking") {
        try {
          if (typeof navigator.vibrate === "function") navigator.vibrate([12, 120, 16, 100, 22, 80, 30, 60, 40]);
        } catch {}
      }
    },
    [clearTimers, reduce, from],
  );

  /** Ready for a new reveal (waiting for the server). */
  const reset = useCallback(() => {
    clearTimers();
    skipWanted.current = false;
    setReveal(null);
    setSkipped(false);
    setPhase("idle");
  }, [clearTimers]);

  const skip = useCallback(() => {
    if (phase === "done") return;
    skipWanted.current = true;
    clearTimers();
    try {
      navigator.vibrate?.(0);
    } catch {}
    if (reveal) {
      setSkipped(true);
      setPhase("done");
    }
  }, [phase, reveal, clearTimers]);

  return { phase, reveal, skipped, play, reset, skip, clearTimers };
}

/**
 * While a reveal overlay is open: Enter, Space or Escape skip the animation, Escape closes
 * the finished result, and the page underneath does not scroll.
 */
export function useOverlayKeys(open: boolean, phase: Phase, skip: () => void, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "done" && (e.key === "Enter" || e.key === " " || e.key === "Escape")) {
        e.preventDefault();
        skip();
      } else if (phase === "done" && e.key === "Escape") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, phase, skip, close]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
}
