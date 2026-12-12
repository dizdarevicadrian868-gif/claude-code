"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { devFillVotes, devMoveClock } from "@/app/(tabs)/battle/cup/actions";

/** Development only (the page renders it only with NODE_ENV=development): move the clock, fake votes. */
export function DevCupPanel({ now }: { now: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (f: () => Promise<void>) =>
    start(async () => {
      await f();
      router.refresh();
    });
  const btn = "rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-mist hover:text-ivory disabled:opacity-40";
  return (
    <section aria-label="Development tools" className="rounded-2xl border border-dashed border-white/15 p-4">
      <p className="text-[10px] uppercase tracking-[0.2em] text-smoke">Dev only · cup clock</p>
      <p className="mt-1 font-mono text-xs text-mist">
        {new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Oslo" }).format(new Date(now))} (Oslo)
      </p>
      <p className="mt-1 text-[11px] text-smoke">Moving the clock forward closes duels in the local database for good. Real time won&rsquo;t reopen them.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={btn} disabled={pending} onClick={() => run(() => devMoveClock("hour"))}>
          +1 hour
        </button>
        <button className={btn} disabled={pending} onClick={() => run(() => devMoveClock("midnight"))}>
          Next midnight
        </button>
        <button className={btn} disabled={pending} onClick={() => run(() => devMoveClock("week"))}>
          Next Monday
        </button>
        <button className={btn} disabled={pending} onClick={() => run(devFillVotes)}>
          Fill open duels with fake votes
        </button>
        <button className={btn} disabled={pending} onClick={() => run(() => devMoveClock("reset"))}>
          Real time
        </button>
      </div>
    </section>
  );
}
