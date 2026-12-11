"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { PerfumeVisual } from "@/components/bottle/PerfumeVisual";
import { RarityBadge } from "@/components/ui/rarity";
import { ScentIcon } from "@/components/ui/ScentIcon";
import { Crown } from "@/components/ui/Wordmark";
import { ChestArt } from "@/components/chest/ChestArt";
import { BATTLE } from "@/config/game";
import { percentages } from "@/lib/game/battle";
import { rankFor } from "@/lib/game/ranks";
import type { SlimPerfume } from "@/lib/perfumes/slim";
import {
  duelTotals,
  vote,
  type DuelView,
  type Stats,
  type VoteResult,
} from "@/app/(tabs)/battle/actions";

type Done = Extract<VoteResult, { ok: true }> & { picked: "left" | "right" };

export function BattleArena({
  initialDuel,
  initialStats,
}: {
  initialDuel: DuelView | null;
  initialStats: Stats;
}) {
  const [duel, setDuel] = useState(initialDuel);
  const [stats, setStats] = useState(initialStats);
  const [result, setResult] = useState<Done | null>(null);
  const [totals, setTotals] = useState<{ left: number; right: number } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const nextRef = useRef<DuelView | null>(null);

  // Live percentages: refresh the totals every few seconds while a result is on screen.
  useEffect(() => {
    if (!result || !duel) return;
    let stopped = false;
    const started = Date.now();
    const t = setInterval(async () => {
      if (Date.now() - started > 60_000) return clearInterval(t);
      const fresh = await duelTotals(duel.id);
      if (!stopped && fresh) setTotals(fresh);
    }, 4000);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [result, duel]);

  function pick(side: "left" | "right") {
    if (!duel || result || pending) return;
    setError(null);
    start(async () => {
      const r = await vote(duel.id, side);
      if (!r.ok) {
        setError(r.error);
        if (r.code === "stale") window.location.reload();
        return;
      }
      nextRef.current = r.next;
      setStats(r.stats);
      setTotals({ left: r.votesLeft, right: r.votesRight });
      setResult({ ...r, picked: side });
    });
  }

  function next() {
    setResult(null);
    setTotals(null);
    setDuel(nextRef.current);
    if (!nextRef.current)
      setError("No new battles right now. Try again later.");
  }

  const split = totals ? percentages(totals.left, totals.right) : null;
  const pct = split ? { left: split.a, right: split.b } : null;

  return (
    <div className="space-y-5">
      <Hud stats={stats} />

      {duel ? (
        <AnimatePresence mode="wait">
          <motion.div
            key={duel.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
          >
            <p className="mb-3 text-center text-[11px] uppercase tracking-[0.22em] text-mist">
              {result ? "The crowd so far" : "Which would the crowd choose?"}
            </p>
            <div className="relative grid grid-cols-2 gap-3">
              {(["left", "right"] as const).map((side) => (
                <Contender
                  key={side}
                  perfume={duel[side]}
                  onPick={() => pick(side)}
                  disabled={!!result || pending}
                  picked={result?.picked === side}
                  percent={pct ? pct[side] : null}
                  favoured={result ? result.favoured === side : false}
                  favouredLabel={
                    result?.decidedBy === "crowd"
                      ? "Crowd favourite"
                      : "Rated higher"
                  }
                />
              ))}
              <span
                aria-hidden
                className="display pointer-events-none absolute left-1/2 top-[38%] grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-gold/40 bg-ink text-xl italic text-gold shadow-[0_0_24px_-6px_rgba(201,169,110,0.7)]"
              >
                vs
              </span>
            </div>

            <div aria-live="polite" className="min-h-[148px] pt-6">
              {pending && !result && (
                <p className="text-center text-sm text-mist">Counting votes…</p>
              )}
              {result && <ResultPanel result={result} onNext={next} />}
            </div>
          </motion.div>
        </AnimatePresence>
      ) : (
        <p className="glass rounded-2xl p-5 text-sm text-mist">
          {error ?? "No battle available right now."}
        </p>
      )}

      {error && duel && (
        <p role="alert" className="text-center text-sm text-[#e08a7a]">
          {error}
        </p>
      )}
    </div>
  );
}

function Contender({
  perfume,
  onPick,
  disabled,
  picked,
  percent,
  favoured,
  favouredLabel,
}: {
  perfume: SlimPerfume;
  onPick: () => void;
  disabled: boolean;
  picked: boolean;
  percent: number | null;
  favoured: boolean;
  favouredLabel: string;
}) {
  const leading = favoured;
  return (
    <motion.button
      type="button"
      onClick={onPick}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.97 }}
      aria-pressed={picked}
      data-vote
      className={`glass relative flex min-h-[268px] flex-col items-center overflow-hidden rounded-3xl px-3 pb-4 pt-5 text-center transition-[border-color,box-shadow] duration-500 ${
        picked
          ? "border-gold/70 shadow-[0_0_32px_-8px_rgba(201,169,110,0.7)]"
          : ""
      } ${disabled && !picked ? "opacity-80" : ""}`}
    >
      <PerfumeVisual perfume={perfume} size={84} />
      <RarityBadge rarity={perfume.rarity} className="mt-3" />
      <span className="display mt-2 line-clamp-3 text-xl leading-tight">
        {perfume.name}
      </span>
      <span className="mt-1 text-[11px] text-mist">{perfume.house}</span>
      {perfume.family_tags.length > 0 && (
        <>
          <span className="mt-2 flex gap-1.5" aria-hidden>
            {perfume.family_tags.slice(0, 3).map((t) => (
              <ScentIcon key={t} tag={t} size={22} />
            ))}
          </span>
          <span className="sr-only">
            Scent: {perfume.family_tags.slice(0, 3).join(", ")}.
          </span>
        </>
      )}

      <span className="mt-auto w-full pt-4">
        {percent === null ? (
          <span className="block rounded-full border border-gold/30 py-2 text-[11px] uppercase tracking-[0.2em] text-gold">
            Vote
          </span>
        ) : (
          <>
            <span
              className={`display block text-3xl ${leading ? "text-gold" : "text-ivory"}`}
            >
              {percent}%
            </span>
            <span
              className="mt-1.5 block h-[3px] overflow-hidden rounded-full bg-white/8"
              aria-hidden
            >
              <motion.span
                className={`block h-full rounded-full ${leading ? "bg-gradient-to-r from-gold-deep to-gold-soft" : "bg-mist/60"}`}
                initial={{ width: 0 }}
                animate={{ width: `${percent}%` }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
            <span className="mt-2 flex min-h-[14px] flex-col items-center gap-1 text-[10px] uppercase tracking-[0.2em]">
              {favoured && (
                <span className="flex items-center gap-1 text-gold">
                  <Crown size={10} /> {favouredLabel}
                </span>
              )}
              {picked && <span className="text-mist">Your vote</span>}
            </span>
          </>
        )}
      </span>
    </motion.button>
  );
}

function ResultPanel({ result, onNext }: { result: Done; onNext: () => void }) {
  const crowd = result.decidedBy === "crowd";
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="text-center"
    >
      <p className="display text-3xl">
        {result.won ? (
          <>
            You read the <span className="italic text-gold-grad">crowd</span>
          </>
        ) : (
          "The crowd leaned the other way"
        )}
      </p>
      <p className="mt-1.5 text-xs text-mist">
        {result.won
          ? `+${result.points} rank points`
          : "No points this time, and nothing lost."}{" "}
        <span className="text-smoke">
          ·{" "}
          {crowd
            ? "Decided by the crowd"
            : `Too few votes yet, so the ratings decided`}
        </span>
      </p>

      {result.chestEarned && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="glass mx-auto mt-5 flex items-center gap-4 rounded-2xl p-3 pr-5 text-left"
        >
          <ChestArt size={64} />
          <div>
            <p className="eyebrow">Chest earned</p>
            <p className="mt-0.5 text-sm text-ivory">
              You have {result.stats.chests_available} to open.{" "}
              <Link
                href="/chests"
                className="text-gold underline underline-offset-4"
              >
                Open now
              </Link>
            </p>
          </div>
        </motion.div>
      )}

      <button
        type="button"
        onClick={onNext}
        autoFocus
        className="mt-6 w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink"
      >
        Next battle
      </button>
    </motion.div>
  );
}

function Hud({ stats }: { stats: Stats }) {
  const rank = rankFor(stats.rank_points);
  const capped = stats.chests_today >= BATTLE.maxChestsPerDay;
  return (
    <div className="glass flex items-center justify-between rounded-2xl px-4 py-3">
      <div>
        <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-gold">
          <Crown size={12} /> {rank.name}
        </p>
        <p className="mt-0.5 text-xs text-mist">
          {stats.rank_points} pts · {stats.wins}/{stats.battles} won
        </p>
      </div>
      <div className="text-right">
        <p className="text-[10px] uppercase tracking-[0.2em] text-smoke">
          {capped ? "Daily chests done" : "Next chest"}
        </p>
        <div
          className="mt-1.5 flex justify-end gap-1.5"
          role="img"
          aria-label={
            capped
              ? `All ${BATTLE.maxChestsPerDay} chests earned today`
              : `${stats.chest_wins} of ${BATTLE.winsPerChest} wins toward the next chest`
          }
        >
          {Array.from({ length: BATTLE.winsPerChest }).map((_, i) => (
            <span
              key={i}
              className={`h-2 w-6 rounded-full ${capped || i < stats.chest_wins ? "bg-gold" : "bg-white/10"}`}
            />
          ))}
        </div>
        <p className="mt-1 text-[10px] text-mist">
          {stats.chests_available > 0 ? (
            <Link
              href="/chests"
              className="text-gold underline underline-offset-2"
            >
              {stats.chests_available} to open
            </Link>
          ) : (
            "0 chests"
          )}{" "}
          · {stats.chests_today}/{BATTLE.maxChestsPerDay} today
        </p>
      </div>
    </div>
  );
}
