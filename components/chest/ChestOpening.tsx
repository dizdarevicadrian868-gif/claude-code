"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChestArt } from "./ChestArt";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityBadge, RarityIcon, RARITY_META } from "@/components/ui/rarity";
import { ScentChip } from "@/components/ui/ScentIcon";
import { Crown } from "@/components/ui/Wordmark";
import { BATTLE } from "@/config/game";
import { openChest, type Reveal } from "@/app/(tabs)/chests/actions";

type Phase = "idle" | "shake" | "burst" | "reveal";

/**
 * The chest opening, about 3 seconds:
 *   shake (1.0 s) → light burst in the rarity colour (0.65 s) → card flip with particles (~1.1 s).
 * A Skip button jumps straight to the result. With reduced motion there is no shaking,
 * flipping or particles: the result simply fades in.
 */
export function ChestOpening({ initialCount }: { initialCount: number }) {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(initialCount);
  const [phase, setPhase] = useState<Phase>("idle");
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [instant, setInstant] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const skipped = useRef(false);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  async function open() {
    if (phase === "shake" || phase === "burst" || count < 1) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    skipped.current = false;
    setError(null);
    setReveal(null);
    setInstant(false);
    setPhase("shake");
    const started = performance.now();

    const res = await openChest();
    if (!res.ok) {
      setPhase("idle");
      setError(res.error);
      return;
    }
    setReveal(res.reveal);
    setCount(res.reveal.chestsAvailable);

    if (reduce || skipped.current) {
      setInstant(true);
      setPhase("reveal");
      return;
    }
    const wait = Math.max(0, 1000 - (performance.now() - started));
    timers.current.push(window.setTimeout(() => setPhase("burst"), wait));
    timers.current.push(
      window.setTimeout(() => setPhase("reveal"), wait + 650),
    );
  }

  function skip() {
    skipped.current = true;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (reveal) {
      setInstant(true);
      setPhase("reveal");
    }
  }

  const animating = phase === "shake" || phase === "burst";
  const meta = reveal ? RARITY_META[reveal.rarity] : null;

  return (
    <div>
      <div
        className="relative grid h-[360px] place-items-center"
        aria-busy={animating}
      >
        {/* Ambient glow, tinted by rarity once known */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full"
          animate={{
            opacity: phase === "idle" ? 0.35 : phase === "shake" ? 0.6 : 1,
            scale: phase === "burst" ? 1.15 : 1,
          }}
          transition={{ duration: 0.5 }}
          style={{
            background: `radial-gradient(closest-side, ${meta && phase !== "shake" ? meta.glow : "rgba(201,169,110,0.35)"}, transparent 72%)`,
          }}
        />

        <AnimatePresence mode="wait">
          {phase !== "reveal" ? (
            <motion.div
              key="chest"
              className="relative"
              exit={{ opacity: 0, scale: 1.25, transition: { duration: 0.25 } }}
            >
              <motion.div
                animate={
                  phase === "shake"
                    ? {
                        rotate: [0, -3, 3, -5, 5, -3, 3, 0],
                        y: [0, -2, 0, -3, 0],
                      }
                    : phase === "burst"
                      ? { scale: [1, 1.12, 1.08], rotate: 0 }
                      : { rotate: 0, scale: 1 }
                }
                transition={
                  phase === "shake"
                    ? { duration: 0.55, repeat: Infinity, ease: "easeInOut" }
                    : { duration: 0.6 }
                }
              >
                <ChestArt size={230} priority glow={phase === "idle"} />
              </motion.div>

              {phase === "burst" && meta && (
                <Burst color={meta.color} glow={meta.glow} />
              )}
            </motion.div>
          ) : (
            reveal && (
              <RevealCard
                key="card"
                reveal={reveal}
                instant={instant || !!reduce}
              />
            )
          )}
        </AnimatePresence>

        {animating && (
          <button
            type="button"
            onClick={skip}
            className="absolute right-0 top-0 rounded-full border border-white/10 px-3 py-1.5 text-[11px] uppercase tracking-[0.2em] text-mist hover:text-ivory"
          >
            Skip
          </button>
        )}
      </div>

      <div aria-live="polite" className="min-h-[150px] text-center">
        {phase === "reveal" && reveal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: instant ? 0 : 0.6, duration: 0.4 }}
          >
            <p className="sr-only">
              {RARITY_META[reveal.rarity].label}: {reveal.perfume.name} by{" "}
              {reveal.perfume.house}.
            </p>
            <p
              className={`text-sm ${reveal.duplicate ? "text-mist" : "text-gold"}`}
            >
              {reveal.duplicate
                ? `Already in your collection, so it becomes +${reveal.xpGained} XP`
                : "New to your collection"}
            </p>
            <p className="mt-1 text-[11px] text-smoke">
              {reveal.collectionSize} perfume
              {reveal.collectionSize === 1 ? "" : "s"} collected
            </p>
          </motion.div>
        )}
        {phase === "idle" && (
          <p className="text-sm text-mist">
            {count > 0
              ? `You have ${count} chest${count === 1 ? "" : "s"} to open.`
              : `No chests yet. Every ${BATTLE.winsPerChest} battle wins earn one.`}
          </p>
        )}
        {animating && <p className="text-sm text-mist">Opening…</p>}
        {error && (
          <p role="alert" className="mt-2 text-sm text-[#e08a7a]">
            {error}
          </p>
        )}

        {!animating && (
          <div className="mt-5 flex flex-col gap-3">
            {count > 0 ? (
              <button
                type="button"
                onClick={open}
                className="w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink"
              >
                {phase === "reveal"
                  ? `Open another (${count} left)`
                  : "Open chest"}
              </button>
            ) : (
              <Link
                href="/battle"
                className="w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink"
              >
                Battle to earn chests
              </Link>
            )}
            {phase === "reveal" && (
              <Link
                href="/profile#collection"
                className="text-[11px] uppercase tracking-[0.2em] text-gold"
              >
                View collection
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Burst({ color, glow }: { color: string; glow: string }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 grid place-items-center"
    >
      <motion.div
        className="absolute h-40 w-40 rounded-full"
        style={{
          background: `radial-gradient(closest-side, #fff8e8, ${glow} 45%, transparent 75%)`,
        }}
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: [0.2, 2.6, 3.2], opacity: [0, 1, 0.85] }}
        transition={{ duration: 0.65, ease: "easeOut" }}
      />
      <motion.div
        className="absolute h-[420px] w-[420px] rounded-full"
        style={{
          background: `repeating-conic-gradient(from 0deg, ${color} 0deg 4deg, transparent 4deg 22deg)`,
          maskImage:
            "radial-gradient(closest-side, black 20%, transparent 70%)",
          WebkitMaskImage:
            "radial-gradient(closest-side, black 20%, transparent 70%)",
        }}
        initial={{ opacity: 0, rotate: 0, scale: 0.4 }}
        animate={{ opacity: [0, 0.55, 0.35], rotate: 25, scale: 1 }}
        transition={{ duration: 0.65, ease: "easeOut" }}
      />
    </div>
  );
}

const PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + (i % 3) * 0.2;
  const dist = 110 + ((i * 37) % 70);
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    s: 3 + (i % 4),
    d: (i % 5) * 0.04,
  };
});

function RevealCard({ reveal, instant }: { reveal: Reveal; instant: boolean }) {
  const m = RARITY_META[reveal.rarity];
  const legendary = reveal.rarity === "legendary";
  return (
    // Opacity lives on the wrapper: opacity on the rotating element would flatten the 3D flip.
    <motion.div
      className="relative"
      style={{ perspective: 900 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: instant ? 0.3 : 0.2 }}
    >
      <motion.div
        className="relative"
        initial={instant ? false : { rotateY: 180, scale: 0.6 }}
        animate={{ rotateY: 0, scale: 1 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformStyle: "preserve-3d" }}
      >
        {!instant &&
          PARTICLES.slice(
            0,
            legendary ? 22 : reveal.rarity === "epic" ? 16 : 10,
          ).map((p, i) => (
            <motion.span
              key={i}
              aria-hidden
              className="absolute left-1/2 top-1/2 rounded-full"
              style={{
                width: p.s,
                height: p.s,
                background: m.color,
                boxShadow: `0 0 8px ${m.glow}`,
              }}
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{ x: p.x, y: p.y, opacity: [0, 1, 0] }}
              transition={{ duration: 1.1, delay: 0.25 + p.d, ease: "easeOut" }}
            />
          ))}

        <article
          className={`relative flex w-[236px] flex-col items-center rounded-3xl bg-ink-2 px-5 pb-6 pt-6 text-center ${legendary ? "shimmer" : ""}`}
          style={{
            border: `1px solid color-mix(in srgb, ${m.color} 65%, transparent)`,
            boxShadow: `0 0 60px -10px ${m.glow}, 0 0 0 0.5px ${m.glow} inset`,
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
        >
          <span
            className="mb-3 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.28em]"
            style={{ color: m.color }}
          >
            <RarityIcon rarity={reveal.rarity} size={12} /> {m.label}
          </span>
          <PerfumeVisual perfume={reveal.perfume} size={104} />
          <h2 className="display mt-4 text-[1.7rem] leading-tight">
            {reveal.perfume.name}
          </h2>
          <p className="mt-1 text-xs text-mist">{reveal.perfume.house}</p>
          {reveal.perfume.family_tags.length > 0 && (
            <p className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1">
              {reveal.perfume.family_tags.slice(0, 3).map((t) => (
                <ScentChip key={t} tag={t} />
              ))}
            </p>
          )}
          <RarityBadge rarity={reveal.rarity} className="mt-4" />
          {reveal.duplicate && (
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/6 px-2 py-0.5 text-[10px] text-mist">
              <Crown size={9} /> +{reveal.xpGained} XP
            </span>
          )}
        </article>

        {/* Card back, seen during the first half of the flip */}
        <div
          aria-hidden
          className="absolute inset-0 grid place-items-center rounded-3xl border border-gold/50 bg-ink-2"
          style={{
            transform: "rotateY(180deg)",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            backgroundImage:
              "repeating-linear-gradient(45deg, rgba(201,169,110,0.08) 0 2px, transparent 2px 14px), repeating-linear-gradient(-45deg, rgba(201,169,110,0.08) 0 2px, transparent 2px 14px)",
            boxShadow: `0 0 50px -12px ${m.glow}`,
          }}
        >
          <span className="grid h-20 w-20 place-items-center rounded-full border border-gold/40 bg-ink text-gold">
            <Crown size={34} />
          </span>
        </div>
      </motion.div>
    </motion.div>
  );
}
