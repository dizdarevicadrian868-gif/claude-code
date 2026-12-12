"use client";
import { useRef, useState } from "react";
import { CUP } from "@/config/cup";
import { Crown } from "@/components/ui/Wordmark";
import { RARITY_META } from "@/components/ui/rarity";
import type { CupDuelView, CupSide } from "@/lib/cup/view";

const weekdayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: CUP.timeZone });
const dayName = (iso: string) => weekdayFmt.format(new Date(iso));

/** One duel in a compact list: names, and once closed the percentages and the winner's crown. */
export function DuelRow({ duel, wide = false }: { duel: CupDuelView; wide?: boolean }) {
  const status =
    duel.status === "open" ? "Open today" : duel.status === "scheduled" ? `Opens ${dayName(duel.opensAt)}` : "Closed";
  return (
    <div className={`rounded-2xl border border-white/8 bg-ink/40 ${wide ? "p-3" : "p-2.5"}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[10px] uppercase tracking-[0.18em] text-smoke">{duel.label}</span>
        <span className={`text-[10px] ${duel.status === "open" ? "text-gold" : "text-smoke"}`}>{status}</span>
      </div>
      <ul className="mt-1.5 space-y-1">
        {(["a", "b"] as const).map((s) => (
          <Line
            key={s}
            side={duel[s]}
            pending={s === "a" ? duel.pendingA : duel.pendingB}
            pct={duel.result ? (s === "a" ? duel.result.pctA : duel.result.pctB) : null}
            winner={duel.result?.winner === s}
            picked={duel.myPick === s}
            wide={wide}
          />
        ))}
      </ul>
    </div>
  );
}

function Line({
  side,
  pending,
  pct,
  winner,
  picked,
  wide,
}: {
  side: CupSide;
  pending: string | null;
  pct: number | null;
  winner: boolean;
  picked: boolean;
  wide: boolean;
}) {
  if (!side) return <li className="truncate py-0.5 text-xs italic text-smoke">{pending ?? "To be decided"}</li>;
  const r = side.perfume.rarity;
  return (
    <li className="flex items-center gap-2 py-0.5">
      <span className="w-5 shrink-0 text-right text-[10px] tabular-nums text-smoke">{side.seed}</span>
      <span className="min-w-0 flex-1">
        <span className={`flex items-center gap-1 truncate text-sm leading-tight ${winner ? "text-ivory" : pct !== null ? "text-mist" : "text-ivory"}`}>
          {winner && (
            <span className="shrink-0 text-gold" aria-label="Winner">
              <Crown size={11} />
            </span>
          )}
          <span className="truncate">{side.perfume.name}</span>
        </span>
        <span className="block truncate text-[10px] text-smoke">
          {side.perfume.house}
          {wide && r && (
            <>
              {" · "}
              <span style={{ color: RARITY_META[r].color }}>{RARITY_META[r].label}</span>
            </>
          )}
          {picked && <span className="text-mist"> · You picked this one</span>}
        </span>
      </span>
      {pct !== null && <span className={`shrink-0 text-sm tabular-nums ${winner ? "text-gold" : "text-mist"}`}>{pct}%</span>}
    </li>
  );
}

/** Tabs per round (Round of 16, Quarterfinals, Semifinals, Final) with that round's duels. */
export function RoundTabs({ duels, initialRound }: { duels: CupDuelView[]; initialRound: number }) {
  const [round, setRound] = useState(initialRound);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const rounds = CUP.rounds;

  function onKey(e: React.KeyboardEvent, i: number) {
    let j = i;
    if (e.key === "ArrowRight") j = (i + 1) % rounds.length;
    else if (e.key === "ArrowLeft") j = (i - 1 + rounds.length) % rounds.length;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = rounds.length - 1;
    else return;
    e.preventDefault();
    setRound(rounds[j].round);
    tabs.current[j]?.focus();
  }

  return (
    <div>
      <div role="tablist" aria-label="Rounds" className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {rounds.map((r, i) => {
          const active = r.round === round;
          return (
            <button
              key={r.round}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              role="tab"
              id={`cup-tab-${r.round}`}
              aria-selected={active}
              aria-controls={`cup-panel-${r.round}`}
              tabIndex={active ? 0 : -1}
              onClick={() => setRound(r.round)}
              onKeyDown={(e) => onKey(e, i)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] uppercase tracking-[0.16em] ${
                active ? "border-gold/60 text-gold" : "border-white/10 text-mist hover:text-ivory"
              }`}
            >
              {r.name}
            </button>
          );
        })}
      </div>
      {rounds.map((r) => (
        <div
          key={r.round}
          role="tabpanel"
          id={`cup-panel-${r.round}`}
          aria-labelledby={`cup-tab-${r.round}`}
          hidden={r.round !== round}
          className="mt-4 grid gap-2.5 sm:grid-cols-2"
        >
          {duels
            .filter((d) => d.round === r.round)
            .map((d) => (
              <DuelRow key={d.id} duel={d} wide />
            ))}
        </div>
      ))}
    </div>
  );
}

/** The whole cup at a glance, one column per round. Scrolls sideways on a phone. */
export function BracketOverview({ duels }: { duels: CupDuelView[] }) {
  return (
    <div
      className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2"
      role="region"
      aria-label="Bracket overview"
      tabIndex={0}
    >
      {CUP.rounds.map((r) => (
        <div key={r.round} className="w-[200px] shrink-0 snap-start">
          <p className="mb-2 text-[10px] uppercase tracking-[0.2em] text-gold">{r.name}</p>
          <div className="flex h-full flex-col justify-around gap-2">
            {duels
              .filter((d) => d.round === r.round)
              .map((d) => (
                <DuelRow key={d.id} duel={d} />
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
