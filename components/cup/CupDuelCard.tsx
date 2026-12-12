"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { RarityBadge } from "@/components/ui/rarity";
import { ScentChip } from "@/components/ui/ScentIcon";
import { castCupVote } from "@/app/(tabs)/battle/cup/actions";
import type { CupDuelView, CupSide } from "@/lib/cup/view";
import { CupBottle } from "./CupBottle";

/**
 * Today's duel, big: tap a side to vote. While the duel is open no counts or percentages are
 * shown, only your own pick. Guests see the duel with "Sign in to vote".
 */
export function CupDuelCard({ duel, signedIn }: { duel: CupDuelView; signedIn: boolean }) {
  const [pick, setPick] = useState<"a" | "b" | null>(duel.myPick);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const canVote = signedIn && duel.status === "open" && !pick && !pending;

  function vote(choice: "a" | "b") {
    if (!canVote) return;
    setError(null);
    start(async () => {
      const r = await castCupVote(duel.id, choice);
      if (r.ok) {
        setPick(choice);
        setMessage(`Voted. +${r.xp} XP`);
      } else {
        setError(r.error);
        if (r.code === "already_voted") setMessage("You have already voted on this duel.");
      }
    });
  }

  const labelId = `cup-duel-${duel.id}`;
  return (
    <section aria-labelledby={labelId} className="glass rounded-3xl p-4">
      <div className="flex items-baseline justify-between">
        <h3 id={labelId} className="eyebrow">
          {duel.roundName} · {duel.label}
        </h3>
        <span className="text-[11px] text-mist">Closes at midnight</span>
      </div>
      <div className="relative mt-3 grid grid-cols-2 gap-3">
        {(["a", "b"] as const).map((s) => (
          <Side
            key={s}
            side={duel[s]}
            picked={pick === s}
            disabled={!canVote}
            onVote={() => vote(s)}
            showVote={signedIn && duel.status === "open" && !pick}
          />
        ))}
        <span
          aria-hidden
          className="display pointer-events-none absolute left-1/2 top-[36%] grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-gold/40 bg-ink text-lg italic text-gold"
        >
          vs
        </span>
      </div>

      <div aria-live="polite" className="mt-3 min-h-[20px] text-center text-xs">
        {pending && <span className="text-mist">Saving your vote…</span>}
        {!pending && message && (
          <span className="inline-flex items-center gap-1.5 text-gold">
            <Check /> {message}
          </span>
        )}
        {!pending && !message && pick && <span className="text-mist">You voted. Results after midnight.</span>}
      </div>
      {error && !message && (
        <p role="alert" className="mt-1 text-center text-xs text-[#e08a7a]">
          {error}
        </p>
      )}
      {!signedIn && (
        <Link
          href="/profile"
          className="mt-3 block w-full rounded-full border border-gold/50 py-2.5 text-center text-sm text-gold"
        >
          Sign in to vote
        </Link>
      )}
    </section>
  );
}

function Side({
  side,
  picked,
  disabled,
  onVote,
  showVote,
}: {
  side: CupSide;
  picked: boolean;
  disabled: boolean;
  onVote: () => void;
  showVote: boolean;
}) {
  if (!side) return <div className="rounded-2xl border border-white/6 p-4 text-center text-xs text-smoke">To be decided</div>;
  const p = side.perfume;
  const family = p.family_tags[0];
  return (
    <button
      type="button"
      onClick={onVote}
      disabled={disabled}
      aria-pressed={picked}
      aria-label={`Vote for ${p.name} by ${p.house}`}
      className={`relative flex min-h-[250px] flex-col items-center rounded-2xl border px-2 pb-3 pt-4 text-center transition-[border-color,box-shadow] duration-300 ${
        picked ? "border-gold/70 shadow-[0_0_28px_-8px_rgba(201,169,110,0.7)]" : "border-white/8"
      } ${disabled && !picked ? "cursor-default" : "hover:border-gold/40"}`}
    >
      <span className="absolute left-2.5 top-2 text-[10px] text-smoke">#{side.seed}</span>
      <CupBottle perfume={p} size={72} />
      <RarityBadge rarity={p.rarity} className="mt-2" />
      <span className="display mt-2 line-clamp-2 text-lg leading-tight">{p.name}</span>
      <span className="mt-0.5 text-[11px] text-mist">{p.house}</span>
      {family && (
        <span className="mt-1.5">
          <ScentChip tag={family} size={16} />
        </span>
      )}
      <span className="mt-auto w-full pt-3">
        {picked ? (
          <span className="flex items-center justify-center gap-1 text-[10px] uppercase tracking-[0.18em] text-gold">
            <Check /> You picked this one
          </span>
        ) : showVote ? (
          <span className="block rounded-full border border-gold/30 py-1.5 text-[11px] uppercase tracking-[0.2em] text-gold">Vote</span>
        ) : (
          <span className="block h-[26px]" />
        )}
      </span>
    </button>
  );
}

function Check() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
