"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "framer-motion";
import { Crown } from "@/components/ui/Wordmark";
import { RarityBadge } from "@/components/ui/rarity";
import s from "@/components/chest/ChestOpening.module.css";
import type { Champion } from "@/lib/cup/server";
import { CupBottle } from "./CupBottle";

type Css = React.CSSProperties & Record<`--${string}`, string | number>;
const GOLD = "#E8C98A";
const DUST = Array.from({ length: 14 }, (_, i) => ({
  x: `${(i * 53) % 100}%`,
  dx: `${((i * 29) % 40) - 20}px`,
  dur: `${5 + ((i * 7) % 5)}s`,
  d: `${(i * 0.37) % 4}s`,
}));

/** "Won the final with 64% against X (36%)", or for a tie, that the higher seed took it. */
function finalLine(c: Champion) {
  const other = c.runnerUp ? ` against ${c.runnerUp.perfume.name}` : "";
  if (c.pct === c.runnerUpPct) return `Tied the final ${c.pct}–${c.runnerUpPct}%${other}; the higher seed takes the crown.`;
  return `Won the final with ${c.pct}%${other}${c.runnerUp ? ` (${c.runnerUpPct}%)` : ""}.`;
}

/** The champion of the week, with a gold crown and a soft gold glow, and the final's percentages. */
export function ChampionCard({ champion, heading = "h2" }: { champion: Champion; heading?: "h2" | "h3" }) {
  const p = champion.perfume.perfume;
  const H = heading;
  return (
    <section aria-label={`Champion of week ${champion.week}`} className="relative overflow-hidden rounded-3xl border border-[#C9A96E]/40 px-5 pb-5 pt-6 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: "radial-gradient(60% 55% at 50% 38%, rgba(232,201,138,0.22), transparent 70%)" }}
      />
      <div className="relative">
        <p className="eyebrow">Champion of week {champion.week}</p>
        <div className="relative mx-auto mt-8 w-fit">
          <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[#E8C98A] drop-shadow-[0_0_10px_rgba(232,201,138,0.7)]" aria-hidden>
            <Crown size={30} />
          </span>
          <CupBottle perfume={p} size={96} />
        </div>
        <H className="display mt-2 text-[2rem] leading-tight">{p.name}</H>
        <p className="text-sm text-mist">{p.house}</p>
        <div className="mt-2 flex justify-center">
          <RarityBadge rarity={p.rarity} />
        </div>
        <p className="mt-3 text-sm text-ivory">{finalLine(champion)}</p>
      </div>
    </section>
  );
}

/**
 * A short golden moment the first time someone sees a new champion on this device: the
 * Legendary reveal's gold glow, rising bottle and crown. Skip, a tap or Escape closes it;
 * with reduced motion it is a calm fade with no movement.
 */
export function ChampionMoment({ champion }: { champion: Champion }) {
  const reduce = !!useReducedMotion();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const skipRef = useRef<HTMLButtonElement>(null);
  const key = `sc-cup-champion-${champion.cupId}`;

  useEffect(() => {
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
    } catch {
      return;
    }
    setOpen(true);
  }, [key]);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    skipRef.current?.focus();
    const t = window.setTimeout(() => setReady(true), reduce ? 300 : 1900);
    const onKey = (e: KeyboardEvent) => {
      // The only control is the Skip/Close button: keep focus on it while the moment is open.
      if (e.key === "Tab") {
        e.preventDefault();
        skipRef.current?.focus();
        return;
      }
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, reduce, close]);

  if (!open) return null;
  const p = champion.perfume.perfume;
  const vars: Css = { "--c": GOLD, "--rise": "1400ms", "--open": "900ms" };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Champion of week ${champion.week}`} className={s.overlay} style={vars} onClick={close}>
      {!reduce && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[9]">
          {DUST.map((d, i) => (
            <span key={i} className={s.dust} style={{ "--x": d.x, "--dx": d.dx, "--dur": d.dur, "--d": d.d } as Css} />
          ))}
        </div>
      )}
      <div className="relative z-20 flex justify-end px-4 pt-[max(16px,env(safe-area-inset-top))]">
        <button
          ref={skipRef}
          type="button"
          onClick={close}
          className="rounded-full border border-white/15 bg-ink/40 px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory"
        >
          {ready ? "Close" : "Skip"}
        </button>
      </div>
      <div aria-hidden className="relative flex-1">
        <div className={`${s.center} ${s.bottleGlow} ${reduce ? s.fadeIn : s.glowIn}`} />
        <div className={`${s.center} ${s.bottlePos}`}>
          <div className={reduce ? s.fadeIn : s.rise}>
            <div className={reduce ? "" : s.float}>
              <span className={`${s.crown} ${reduce ? "" : s.crownIn}`}>
                <Crown size={40} />
              </span>
              <CupBottle perfume={p} size={140} />
            </div>
          </div>
        </div>
      </div>
      <div className={`relative z-20 px-6 pb-[max(40px,env(safe-area-inset-bottom))] text-center ${s.fadeIn}`} style={{ "--delay": reduce ? "0ms" : "900ms" } as Css}>
        <p className="eyebrow">Champion of week {champion.week}</p>
        <p className="display mt-2 text-[2.3rem] leading-tight">{p.name}</p>
        <p className="text-sm text-mist">
          {p.house} · {champion.pct === champion.runnerUpPct ? `won the final on seed` : `won the final with ${champion.pct}%`}
        </p>
      </div>
    </div>,
    document.body,
  );
}
