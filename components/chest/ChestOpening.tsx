"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useReducedMotion } from "framer-motion";
import { ChestArt } from "./ChestArt";
import { CHEST_TIMINGS, REDUCED_TIMING, type ChestTiming, type Phase } from "./chestTimeline";
import { useOverlayKeys, useRevealPlayer } from "./useRevealPlayer";
import s from "./ChestOpening.module.css";
import { Bottle } from "@/components/bottle/Bottle";
import { bottleFor } from "@/lib/bottles/catalog";
import { noirBottle } from "@/lib/bottles/archetypes";
import { RarityBadge, RarityIcon, RARITY_META } from "@/components/ui/rarity";
import { ScentChip, scentColor } from "@/components/ui/ScentIcon";
import { Crown } from "@/components/ui/Wordmark";
import { BATTLE } from "@/config/game";
import { openChest, type Reveal } from "@/app/(tabs)/chests/actions";

const CHEST_SRC = "/chest/chest-720.webp";
const GOLD = "#C9A96E";

type Css = React.CSSProperties & Record<`--${string}`, string | number>;

function rgba(hex: string, a: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return `rgba(201,169,110,${a})`;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Fixed, pre-computed decoration (no randomness at render, so no hydration surprises). */
const SPARKS = Array.from({ length: 9 }, (_, i) => ({ l: `${12 + i * 9.5}%`, dx: `${((i * 37) % 30) - 15}px`, d: `${(i * 0.13) % 0.9}s` }));
const MIST = [
  { ox: "0vmax", oy: "0vmax", size: "80vmax", s: 1.7, k: 1, d: "0s", tint: 0 },
  { ox: "-24vmax", oy: "-12vmax", size: "70vmax", s: 1.5, k: 0.85, d: "0.08s", tint: 0 },
  { ox: "22vmax", oy: "-18vmax", size: "66vmax", s: 1.6, k: 0.8, d: "0.14s", tint: 1 },
  { ox: "-16vmax", oy: "20vmax", size: "72vmax", s: 1.5, k: 0.9, d: "0.05s", tint: 0 },
  { ox: "20vmax", oy: "16vmax", size: "64vmax", s: 1.6, k: 0.75, d: "0.18s", tint: 1 },
  { ox: "2vmax", oy: "-30vmax", size: "60vmax", s: 1.5, k: 0.7, d: "0.22s", tint: 0 },
];
const SPARKLES = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const r = 90 + ((i * 53) % 90);
  return { x: `${Math.round(Math.cos(a) * r)}px`, y: `${Math.round(Math.sin(a) * r * 0.8) - 60}px`, d: `${(i * 0.07) % 0.8}s` };
});
const DUST = Array.from({ length: 18 }, (_, i) => ({
  x: `${(i * 53) % 100}%`,
  dx: `${((i * 29) % 40) - 20}px`,
  dur: `${5 + ((i * 7) % 5)}s`,
  d: `${(i * 0.37) % 4}s`,
}));

/** Stripe positions: an even fan, wider and more spread for higher rarities. */
function stripes(t: ChestTiming) {
  const n = t.stripeCount;
  return Array.from({ length: n }, (_, i) => {
    const f = n === 1 ? 0 : i / (n - 1) - 0.5; // -0.5 .. 0.5
    return { x: `calc(var(--cw) * ${(f * 0.62).toFixed(3)})`, a: `${(f * 34).toFixed(1)}deg`, d: `${(Math.abs(f) * 0.18).toFixed(2)}s` };
  });
}

/**
 * Free chest opening. The server (open_chest) decides the perfume first; the animation only reveals it.
 *   idle (waiting for the server) → shaking → opening → stripes (rarity) → mist (scent colour) → reveal → done
 * Skip, a tap, Enter, Space or Escape jumps to the final state. Reduced motion: a calm glow and a crossfade.
 * `preview` (development only, see the chests page) plays a given result without opening a real chest.
 */
export function ChestOpening({ initialCount, preview }: { initialCount: number; preview?: Reveal }) {
  const reduce = !!useReducedMotion();
  const [count, setCount] = useState(initialCount);
  const [open, setOpen] = useState(false);
  const [lastReveal, setLastReveal] = useState<Reveal | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const openButton = useRef<HTMLButtonElement>(null);
  const { phase, reveal, skipped, play, reset, skip, clearTimers } = useRevealPlayer({ reduce, from: "shaking" });

  useEffect(() => {
    setMounted(true);
    // Preload the large chest art so nothing pops in when the overlay opens.
    const img = new window.Image();
    img.src = CHEST_SRC;
  }, []);

  async function start() {
    if (open || count < 1) return;
    setError(null);
    reset();
    setOpen(true);
    if (preview) {
      play(preview);
      return;
    }
    const res = await openChest();
    if (!res.ok) {
      setOpen(false);
      setError(res.error);
      return;
    }
    setCount(res.reveal.chestsAvailable);
    setLastReveal(res.reveal);
    play(res.reveal);
  }

  const close = useCallback(() => {
    clearTimers();
    setOpen(false);
    window.setTimeout(() => openButton.current?.focus(), 0);
  }, [clearTimers]);

  useOverlayKeys(open, phase, skip, close);

  const shown = lastReveal ?? null;

  return (
    <div>
      <div className="relative grid h-[300px] place-items-center">
        <ChestArt size={230} priority />
      </div>
      <div aria-live="polite" className="min-h-[120px] text-center">
        {shown && !open && (
          <p className="text-sm text-mist">
            Last chest: <span className="text-ivory">{shown.perfume.name}</span> ({RARITY_META[shown.rarity].label})
          </p>
        )}
        <p className="mt-1 text-sm text-mist">
          {count > 0
            ? `You have ${count} chest${count === 1 ? "" : "s"} to open.`
            : `No chests yet. Every ${BATTLE.winsPerChest} battle wins earn one.`}
        </p>
        {preview && <p className="mt-1 text-[11px] text-smoke">Development preview: {RARITY_META[preview.rarity].label}. No real chest is opened.</p>}
        {error && (
          <p role="alert" className="mt-2 text-sm text-[#e08a7a]">
            {error}
          </p>
        )}
        <div className="mt-5 flex flex-col gap-3">
          {count > 0 ? (
            <button
              ref={openButton}
              type="button"
              onClick={start}
              disabled={open}
              className="w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink disabled:opacity-60"
            >
              Open chest
            </button>
          ) : (
            <Link
              href="/battle"
              className="w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink"
            >
              Battle to earn chests
            </Link>
          )}
        </div>
      </div>

      {mounted &&
        open &&
        createPortal(
          <RevealOverlay phase={phase} reveal={reveal} skipped={skipped} reduce={reduce} onSkip={skip}>
            {count > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  // Let the overlay unmount, then start the next chest.
                  window.setTimeout(() => openButton.current?.click(), 0);
                }}
                className="w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink"
              >
                Open another ({count} left)
              </button>
            ) : (
              <Link
                href="/battle"
                className="w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink"
              >
                Battle to earn chests
              </Link>
            )}
            <div className="flex items-center justify-center gap-6">
              <Link href="/profile#collection" className="text-[11px] uppercase tracking-[0.2em] text-gold">
                View collection
              </Link>
              <button type="button" onClick={close} className="text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory">
                Done
              </button>
            </div>
          </RevealOverlay>,
          document.body,
        )}
    </div>
  );
}

/**
 * The full-screen reveal: rarity stripes, scent mist and the bottle rising, then the result.
 * Used by chest openings and, with variant "gift" (no chest), by the Premium welcome gift.
 * `children` are the buttons shown once the reveal is done.
 */
export function RevealOverlay({
  phase,
  reveal,
  skipped,
  reduce,
  onSkip,
  variant = "chest",
  children,
}: {
  phase: Phase;
  reveal: Reveal | null;
  skipped: boolean;
  reduce: boolean;
  onSkip: () => void;
  variant?: "chest" | "gift";
  children: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const skipBtn = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const done = phase === "done";

  useEffect(() => {
    if (!done) skipBtn.current?.focus();
  }, [done]);
  useEffect(() => {
    if (done) heading.current?.focus();
  }, [done]);

  // Keep Tab inside the dialog.
  function trap(e: React.KeyboardEvent) {
    if (e.key !== "Tab" || !root.current) return;
    const items = [...root.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), [tabindex='0']")];
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const t = reveal ? CHEST_TIMINGS[reveal.rarity] : CHEST_TIMINGS.common;
  const label = reveal ? RARITY_META[reveal.rarity].label : "";
  const family = reveal?.perfume.family_tags[0];
  const mistColor = family ? scentColor(family) : GOLD;
  const vars: Css = {
    "--shake": `${t.shake}ms`,
    "--open": `${t.open}ms`,
    "--stripes": `${reduce ? REDUCED_TIMING.glow * 2 : t.stripes}ms`,
    "--mist": `${t.mist}ms`,
    "--reveal": `${t.reveal}ms`,
    "--rise": `${t.rise}ms`,
    "--c": t.color,
  };
  const at = (p: Phase) => phase === p;
  const gift = variant === "gift";
  const chestVisible = !gift && (at("idle") || at("shaking") || at("opening") || at("stripes") || at("mist"));
  const animate = !skipped && !reduce;

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={gift ? "Your Premium welcome gift" : "Opening a chest"}
      className={s.overlay}
      style={vars}
      onKeyDown={trap}
      onClick={done ? undefined : onSkip}
    >
      {/* Legendary soft flash: once, at the start of the stripes */}
      {animate && t.flash && at("stripes") && <div aria-hidden className={s.flash} />}
      {animate && t.goldDust && (at("reveal") || done) && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-[9]">
          {DUST.map((d, i) => (
            <span key={i} className={s.dust} style={{ "--x": d.x, "--dx": d.dx, "--dur": d.dur, "--d": d.d } as Css} />
          ))}
        </div>
      )}

      <div className={s.top}>
        {!done && (
          <button
            ref={skipBtn}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSkip();
            }}
            className="rounded-full border border-white/15 bg-ink/40 px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory"
          >
            Skip
          </button>
        )}
      </div>

      <div aria-hidden className={`${s.stage} ${animate && t.flash && at("stripes") ? s.screenShake : ""}`}>
        {/* Light behind the chest */}
        {animate && (at("opening") || (at("stripes") && !gift)) && <div className={`${s.center} ${s.backlight} ${s.glowIn}`} />}
        {(at("stripes") || at("mist")) && <div className={`${s.center} ${s.rarityGlow} ${s.glowInSlow} ${at("mist") ? s.stripesOut : ""}`} />}

        {/* Rarity stripes */}
        {animate && (at("stripes") || at("mist")) && (
          <div className={`${s.stripes} ${at("mist") ? s.stripesOut : ""}`}>
            {stripes(t).map((st, i) => (
              <div key={i} className={s.stripeArm} style={{ "--x": st.x, "--a": st.a } as Css}>
                <div className={`${s.stripe} ${t.pulse ? s.pulse : ""}`} style={{ "--w": `${t.stripeWidth}px`, "--d": st.d } as Css} />
              </div>
            ))}
          </div>
        )}
        {animate && t.flash && at("stripes") &&
          SPARKLES.map((p, i) => <span key={i} className={s.sparkle} style={{ "--x": p.x, "--y": p.y, "--d": p.d } as Css} />)}

        {/* Chest */}
        {chestVisible && (
          <div className={`${s.center} ${s.chestPos} ${at("mist") ? s.fadeAway : ""}`}>
            <div className={`${s.chestBody} ${animate && at("shaking") ? s.shake : ""} ${animate && at("opening") ? s.bump : ""}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- preloaded static art, shown at once */}
              <img src={CHEST_SRC} alt="" className={s.chestImg} draggable={false} />
            </div>
            {animate && at("shaking") &&
              SPARKS.map((p, i) => <span key={i} className={s.spark} style={{ "--l": p.l, "--dx": p.dx, "--d": p.d } as Css} />)}
            {animate && (at("opening") || at("stripes") || at("mist")) && <div className={s.seam} />}
          </div>
        )}
        {reveal && (at("stripes") || at("mist")) && (
          <p className={`${s.label} ${at("mist") ? s.stripesOut : ""}`}>
            <RarityIcon rarity={reveal.rarity} size={13} /> {label}
          </p>
        )}

        {/* Scent mist: pours out of the chest, fills the screen, then dissolves from the centre */}
        {animate && reveal && (at("mist") || at("reveal")) && (
          <>
            <div className={`${s.mistWrap} ${at("reveal") ? s.mistOut : ""}`}>
              {MIST.map((m, i) => {
                const c = m.tint ? mixWhite(mistColor, 0.3) : mistColor;
                return (
                  <div key={i} className={s.mistSwirl} style={{ "--rot": `${(i % 2 ? -1 : 1) * (28 + i * 6)}deg` } as Css}>
                    <div
                      className={s.mistBlob}
                      style={
                        {
                          "--ox": m.ox,
                          "--oy": m.oy,
                          "--size": m.size,
                          "--s": m.s,
                          "--o": (t.mistOpacity * m.k).toFixed(2),
                          "--d": m.d,
                          "--m1": rgba(c, 0.95),
                          "--m2": rgba(c, 0.55),
                          "--m3": rgba(c, 0),
                        } as Css
                      }
                    />
                  </div>
                );
              })}
            </div>
            {at("reveal") && <div className={s.clear} />}
          </>
        )}

        {/* The bottle, floating in a soft glow of the rarity colour */}
        {reveal && (at("reveal") || done) && (
          <>
            <div className={`${s.center} ${s.bottleGlow} ${animate && at("reveal") ? s.glowIn : reduce && !skipped ? s.fadeIn : ""}`} style={{ "--open": `${t.rise}ms` } as Css} />
            <div className={`${s.center} ${s.bottlePos}`}>
              <div className={animate && at("reveal") ? s.rise : reduce && !skipped ? s.fadeIn : ""}>
                <div className={reduce ? "" : s.float}>
                  {t.crown && (
                    <span className={`${s.crown} ${animate && at("reveal") ? s.crownIn : ""}`}>
                      <Crown size={40} />
                    </span>
                  )}
                  <Bottle
                    spec={bottleFor({ house: reveal.perfume.house, name: reveal.perfume.name }) ?? noirBottle(reveal.perfume.slug, reveal.perfume.family_tags)}
                    tags={reveal.perfume.family_tags}
                    size={150}
                    label=""
                  />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className={s.result}>
        {reveal && (at("reveal") || done) && (
          <ResultText reveal={reveal} gift={gift} animate={animate && at("reveal")} calm={reduce && !skipped} revealMs={t.reveal} headingRef={heading} />
        )}
        {/* Announced once the result is fully shown */}
        <p className="sr-only" aria-live="polite">
          {done && reveal
            ? `${gift ? "Premium welcome gift. " : ""}${label}: ${reveal.perfume.name} by ${reveal.perfume.house}. ${dupLine(reveal, gift)}`
            : ""}
        </p>
        {done && (
          <div className={`mt-5 flex flex-col gap-3 ${reduce || skipped ? "" : s.fadeIn}`} onClick={(e) => e.stopPropagation()}>
            {children}
          </div>
        )}
      </div>
    </div>
  );
}

function mixWhite(hex: string, w: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = (v: number) => Math.round(v + (255 - v) * w).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/** The screen-reader line for a duplicate or a new perfume. */
function dupLine(r: Reveal, gift: boolean) {
  if (!r.duplicate) return gift ? "New to your collection. Yours to keep." : "New to your collection.";
  return gift
    ? `You already own every ${RARITY_META[r.rarity].label} perfume, so your gift becomes ${r.xpGained} XP.`
    : `Already in your collection, so it becomes ${r.xpGained} XP.`;
}

function ResultText({
  reveal,
  gift,
  animate,
  calm,
  revealMs,
  headingRef,
}: {
  reveal: Reveal;
  gift: boolean;
  animate: boolean;
  calm: boolean;
  revealMs: number;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const xp = useCountUp(reveal.duplicate ? reveal.xpGained : 0, animate ? 900 : 0, animate ? revealMs * 0.55 : 0);
  const cls = animate ? s.in : calm ? s.fadeIn : "";
  // Staggered entrance only in the full animation; reduced motion is one crossfade.
  const d = (f: number) => (animate ? ({ "--delay": `${Math.round(revealMs * f)}ms` } as Css) : undefined);
  return (
    <div>
      <h2 ref={headingRef} tabIndex={-1} className={`display text-[2.1rem] leading-tight ${s.heading} ${cls}`} style={d(0.35)}>
        {reveal.perfume.name}
      </h2>
      <p className={`mt-1 text-sm text-mist ${cls}`} style={d(0.42)}>
        {reveal.perfume.house}
      </p>
      <div className={`mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 ${cls}`} style={d(0.5)}>
        <RarityBadge rarity={reveal.rarity} />
        {reveal.perfume.family_tags.slice(0, 3).map((tag) => (
          <ScentChip key={tag} tag={tag} />
        ))}
      </div>
      <p className={`mt-3 text-sm ${reveal.duplicate ? "text-mist" : "text-gold"} ${cls}`} style={d(0.55)}>
        {reveal.duplicate ? (
          gift ? (
            <>
              You already own every {RARITY_META[reveal.rarity].label}, so your gift becomes{" "}
              <span className="tabular-nums text-gold">+{xp} XP</span>
            </>
          ) : (
            <>
              Duplicate · dup. <span className="tabular-nums text-gold">+{xp} XP</span>
            </>
          )
        ) : gift ? (
          "Premium welcome gift · yours to keep"
        ) : (
          "New to your collection"
        )}
      </p>
      <p className={`mt-1 text-[11px] uppercase tracking-[0.2em] text-smoke ${cls}`} style={d(0.6)}>
        {reveal.collectionSize} perfume{reveal.collectionSize === 1 ? "" : "s"} collected
      </p>
    </div>
  );
}

/** Counts up to `to` after `delay` ms; returns the final value at once when duration is 0. */
function useCountUp(to: number, duration: number, delay: number) {
  const [v, setV] = useState(duration ? 0 : to);
  useEffect(() => {
    if (!duration) {
      setV(to);
      return;
    }
    let raf = 0;
    let start = 0;
    const timer = window.setTimeout(() => {
      const step = (now: number) => {
        if (!start) start = now;
        const p = Math.min(1, (now - start) / duration);
        setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [to, duration, delay]);
  return v;
}
