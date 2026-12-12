import { execFile, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { CUP, CUP_BONUS_MIN_DAYS, CUP_WEEK_BONUS_XP, CUP_XP_PER_VOTE } from "@/config/cup";
import { RARITIES, type Rarity } from "@/config/game";
import { buildSchedule, feedersOf, nextOf } from "@/lib/cup/bracket";
import { mainFamily, manualLineup, pickLineup, type LineupCandidate } from "@/lib/cup/lineup";
import { addDays, isoWeek, localDate, startOfDay, weekStartOf } from "@/lib/cup/time";
import { toDuelView, type CupDuelRow } from "@/lib/cup/view";

const H = 3_600_000;

describe("Crown Cup config", () => {
  it("has 16 perfumes and 15 duels over seven days, with the asked rewards", () => {
    expect(CUP.size).toBe(16);
    expect(CUP.rounds.reduce((n, r) => n + r.duels, 0)).toBe(15);
    expect(CUP.schedule).toEqual({ 1: [0, 0, 0, 0, 1, 1, 1, 1], 2: [2, 2, 3, 3], 3: [4, 5], 4: [6] });
    expect(CUP.timeZone).toBe("Europe/Oslo");
    expect([CUP_XP_PER_VOTE, CUP_WEEK_BONUS_XP, CUP_BONUS_MIN_DAYS]).toEqual([5, 25, 5]);
  });
});

describe("Oslo calendar (injected clock)", () => {
  it("finds the Monday of the week, switching exactly at Monday 00:00 Oslo time", () => {
    // Sunday 2026-12-13 23:59 in Oslo (UTC+1) is 22:59 UTC.
    expect(weekStartOf(new Date("2026-12-13T22:59:00Z"))).toBe("2026-12-07");
    expect(weekStartOf(new Date("2026-12-13T23:00:00Z"))).toBe("2026-12-14");
    // In summer (UTC+2) the week starts at 22:00 UTC on Sunday.
    expect(weekStartOf(new Date("2026-06-14T21:59:00Z"))).toBe("2026-06-08");
    expect(weekStartOf(new Date("2026-06-14T22:00:00Z"))).toBe("2026-06-15");
  });

  it("knows local midnight in winter and summer", () => {
    expect(startOfDay("2026-12-14").toISOString()).toBe("2026-12-13T23:00:00.000Z");
    expect(startOfDay("2026-06-15").toISOString()).toBe("2026-06-14T22:00:00.000Z");
    expect(localDate(new Date("2026-12-13T23:30:00Z"))).toBe("2026-12-14");
  });

  it("numbers weeks the ISO way", () => {
    expect(isoWeek("2026-12-14")).toBe(51);
    expect(isoWeek("2026-12-28")).toBe(53);
    expect(isoWeek("2027-01-04")).toBe(1);
  });
});

describe("schedule", () => {
  const plan = buildSchedule("2026-12-14");

  it("opens the duels on the asked days, each for its whole day", () => {
    const byDay = (day: number) => plan.filter((d) => d.day === day).map((d) => `${d.round}.${d.slot}`);
    expect(byDay(0)).toEqual(["1.1", "1.2", "1.3", "1.4"]);
    expect(byDay(1)).toEqual(["1.5", "1.6", "1.7", "1.8"]);
    expect(byDay(2)).toEqual(["2.1", "2.2"]);
    expect(byDay(3)).toEqual(["2.3", "2.4"]);
    expect(byDay(4)).toEqual(["3.1"]);
    expect(byDay(5)).toEqual(["3.2"]);
    expect(byDay(6)).toEqual(["4.1"]);
    for (const d of plan) {
      expect(d.opensAt.toISOString()).toBe(startOfDay(addDays("2026-12-14", d.day)).toISOString());
      expect(d.closesAt.toISOString()).toBe(startOfDay(addDays("2026-12-14", d.day + 1)).toISOString());
    }
    // The final closes exactly when the next cup starts.
    expect(plan.at(-1)!.closesAt.toISOString()).toBe(startOfDay("2026-12-21").toISOString());
  });

  it("seeds the round of 16 so every seed plays once and 1 and 2 can only meet in the final", () => {
    const seeds = plan.filter((d) => d.round === 1).flatMap((d) => [d.seedA, d.seedB]);
    expect([...seeds].sort((a, b) => a! - b!)).toEqual(Array.from({ length: 16 }, (_, i) => i + 1));
    expect(plan.filter((d) => d.round > 1).every((d) => d.seedA === null && d.seedB === null)).toBe(true);
    const half = (seed: number) => (CUP.firstRound.findIndex((p) => p.includes(seed)) < 4 ? "top" : "bottom");
    expect(half(1)).not.toBe(half(2));
  });

  it("follows the asked bracket paths", () => {
    expect(feedersOf(2, 1)).toEqual([{ round: 1, slot: 1 }, { round: 1, slot: 2 }]);
    expect(feedersOf(2, 2)).toEqual([{ round: 1, slot: 3 }, { round: 1, slot: 4 }]);
    expect(feedersOf(3, 1)).toEqual([{ round: 2, slot: 1 }, { round: 2, slot: 2 }]);
    expect(feedersOf(3, 2)).toEqual([{ round: 2, slot: 3 }, { round: 2, slot: 4 }]);
    expect(feedersOf(4, 1)).toEqual([{ round: 3, slot: 1 }, { round: 3, slot: 2 }]);
    expect(nextOf(1, 3)).toEqual({ round: 2, slot: 2, side: "a" });
    expect(nextOf(1, 4)).toEqual({ round: 2, slot: 2, side: "b" });
    expect(nextOf(4, 1)).toBeNull();
  });

  it("handles the week summer time ends: that Sunday's final is open 25 hours", () => {
    const week = buildSchedule("2026-10-19");
    const final = week.find((d) => d.round === 4)!;
    expect(final.opensAt.toISOString()).toBe("2026-10-24T22:00:00.000Z");
    expect(final.closesAt.toISOString()).toBe("2026-10-25T23:00:00.000Z");
    expect(final.closesAt.getTime() - final.opensAt.getTime()).toBe(25 * H);
    for (const d of week.filter((x) => x.round < 4)) expect(d.closesAt.getTime() - d.opensAt.getTime()).toBe(24 * H);
  });

  it("handles the week summer time starts: that Sunday's final is open 23 hours", () => {
    const week = buildSchedule("2027-03-22");
    const final = week.find((d) => d.round === 4)!;
    expect(final.opensAt.toISOString()).toBe("2027-03-27T23:00:00.000Z");
    expect(final.closesAt.toISOString()).toBe("2027-03-28T22:00:00.000Z");
    expect(final.closesAt.getTime() - final.opensAt.getTime()).toBe(23 * H);
    // And the next cup starts at Monday 00:00 summer time.
    expect(weekStartOf(new Date("2027-03-28T21:59:59Z"))).toBe("2027-03-22");
    expect(weekStartOf(new Date("2027-03-28T22:00:00Z"))).toBe("2027-03-29");
  });
});

// A made-up catalogue: 10 families × 4 rarities × 10 perfumes.
const FAMILIES = ["woody", "floral", "fresh", "citrus", "amber", "sweet", "spicy", "aquatic", "green", "fruity"];
const catalogue: LineupCandidate[] = FAMILIES.flatMap((f, fi) =>
  RARITIES.flatMap((r, ri) =>
    Array.from({ length: 10 }, (_, k) => {
      const n = fi * 100 + ri * 10 + k;
      return { id: n, slug: `p-${n}`, rarity: r as Rarity, family_tags: [f, "musky"], popularity: 10_000 - n, elo: 1000 + ((n * 37) % 500) };
    }),
  ),
);

describe("lineup", () => {
  it("is reproducible for a week and different for another week", () => {
    const a = pickLineup(catalogue, "2026-12-14", []).map((p) => p.id);
    expect(pickLineup(catalogue, "2026-12-14", []).map((p) => p.id)).toEqual(a);
    expect(pickLineup(catalogue, "2026-12-21", []).map((p) => p.id)).not.toEqual(a);
    expect(new Set(a).size).toBe(16);
  });

  it("keeps to at most 3 per main family and 6 per rarity, and seeds by rating", () => {
    for (const week of ["2026-12-14", "2026-12-21", "2027-01-04", "2027-03-22", "2027-10-25"]) {
      const l = pickLineup(catalogue, week, []);
      const count = (key: (p: LineupCandidate) => string) =>
        Math.max(...Object.values(l.reduce<Record<string, number>>((m, p) => ({ ...m, [key(p)]: (m[key(p)] ?? 0) + 1 }), {})));
      expect(count((p) => mainFamily(p)!)).toBeLessThanOrEqual(3);
      expect(count((p) => p.rarity!)).toBeLessThanOrEqual(6);
      for (let i = 1; i < l.length; i++) expect(l[i - 1].elo).toBeGreaterThanOrEqual(l[i].elo);
    }
  });

  it("never repeats a perfume from the previous 4 cups", () => {
    const recent = new Set<number | string>();
    let week = "2026-12-14";
    const history: (number | string)[][] = [];
    for (let i = 0; i < 6; i++) {
      const lastFour = history.slice(-4).flat();
      const l = pickLineup(catalogue, week, lastFour).map((p) => p.id);
      for (const id of l) expect(lastFour).not.toContain(id);
      history.push(l);
      l.forEach((id) => recent.add(id));
      week = addDays(week, 7);
    }
  });

  it("only picks perfumes with a rarity and a scent family", () => {
    const messy = [
      ...catalogue,
      ...Array.from({ length: 50 }, (_, i) => ({ id: `x${i}`, slug: `x-${i}`, rarity: null, family_tags: ["woody"], popularity: 1e9, elo: 2000 })),
      ...Array.from({ length: 50 }, (_, i) => ({ id: `y${i}`, slug: `y-${i}`, rarity: "rare" as const, family_tags: [], popularity: 1e9, elo: 2000 })),
    ];
    const l = pickLineup(messy, "2026-12-14", []);
    expect(l.every((p) => p.rarity && p.family_tags.length)).toBe(true);
  });

  it("fails loudly when the rules can't be met", () => {
    expect(() => pickLineup(catalogue.filter((p) => p.family_tags[0] === "woody"), "2026-12-14", [])).toThrow();
  });

  it("accepts a manual lineup only with 16 known, different slugs", () => {
    const slugs = catalogue.slice(0, 16).map((p) => p.slug);
    expect("lineup" in manualLineup(slugs, catalogue)).toBe(true);
    expect(manualLineup(slugs.slice(0, 15), catalogue)).toEqual({ error: "needs exactly 16 slugs" });
    expect("error" in manualLineup([...slugs.slice(0, 15), slugs[0]], catalogue)).toBe(true);
    expect("error" in manualLineup([...slugs.slice(0, 15), "nope"], catalogue)).toBe(true);
    expect(JSON.parse(readFileSync("data/cup-lineups.json", "utf8"))).toBeTypeOf("object");
  });
});

describe("results stay hidden while a duel is open", () => {
  const row = (over: Partial<CupDuelRow>): CupDuelRow => ({
    id: 1,
    cup_id: 1,
    round: 1,
    slot: 1,
    perfume_a_id: 10,
    perfume_b_id: 20,
    opens_at: "2026-12-13T23:00:00Z",
    closes_at: "2026-12-14T23:00:00Z",
    winner_id: null,
    votes_a: 37,
    votes_b: 12,
    status: "open",
    ...over,
  });
  const side = () => null;

  it("shows no counts, percentages or winner while open (only your own pick)", () => {
    const v = toDuelView(row({}), side, "a");
    expect(v.result).toBeNull();
    expect(v.myPick).toBe("a");
    expect(JSON.stringify(v)).not.toMatch(/votes|pct|total|:37|:12[,}]/);
  });

  it("shows percentages and the winner once closed", () => {
    const v = toDuelView(row({ status: "closed", winner_id: 10 }), side, null);
    expect(v.result).toEqual({ pctA: 76, pctB: 24, total: 49, winner: "a" });
  });

  it("a closed duel with no votes shows 50/50 and its winner", () => {
    const v = toDuelView(row({ status: "closed", votes_a: 0, votes_b: 0, winner_id: 20 }), side, null);
    expect(v.result).toEqual({ pctA: 50, pctB: 50, total: 0, winner: "b" });
  });
});

describe("cup votes never touch battles, chests, odds, rarity or rank", () => {
  const sql = readFileSync("supabase/migrations/0011_crown_cup.sql", "utf8").replace(/--.*$/gm, "");
  it("no chest, rank, battle, Elo or rarity columns are written, and premium is not read", () => {
    expect(sql).not.toMatch(/chests_available|chests_today|chest_wins|rank_points|\bwins\b|\bbattles\b|\belo\b|rarity|premium|subscription/i);
    expect(sql).not.toMatch(/function public\.(open_chest|cast_vote|next_duel)/);
  });
  it("only the server can create, advance or vote", () => {
    for (const f of ["cup_create", "cup_advance", "cup_vote"]) {
      expect(sql).toMatch(new RegExp(`revoke all on function public\\.${f}\\([^)]*\\) from public, anon, authenticated;`));
      expect(sql).toMatch(new RegExp(`grant execute on function public\\.${f}\\([^)]*\\) to service_role;`));
    }
  });
});

// ---------------------------------------------------------------------------------------------
// Against the local Supabase database (Docker), with the clock injected through p_now.
// Each case runs in a transaction that is rolled back; the concurrency case cleans up after
// itself. Skipped when the local database is not running.
const DB = "supabase_db_scent-crown";
function dbUp() {
  try {
    const out = execFileSync("docker", ["exec", DB, "psql", "-U", "postgres", "-tAc", "select to_regprocedure('public.cup_advance(timestamptz,integer,integer,text)') is not null"], {
      stdio: ["ignore", "pipe", "ignore"],
    });
    return out.toString().trim() === "t";
  } catch {
    return false;
  }
}
const up = dbUp();
const psql = (script: string) =>
  execFileSync("docker", ["exec", "-i", DB, "psql", "-U", "postgres", "-tAq", "-v", "ON_ERROR_STOP=1"], { input: script, stdio: ["pipe", "pipe", "pipe"] })
    .toString()
    .split("\n")
    .filter((l) => l.startsWith("#"))
    .map((l) => l.slice(1));

const WEEK = "2090-01-02"; // a Monday far away, so it never meets a real cup
const U1 = "00000000-0000-4000-8000-0000000c0001";
const U2 = "00000000-0000-4000-8000-0000000c0002";

/** SQL that creates the test cup from 16 real perfume ids, seeded 1–16 in id order. */
function createCup(week = WEEK) {
  const duels = buildSchedule(week).map((d) => ({
    round: d.round,
    slot: d.slot,
    seedA: d.seedA,
    seedB: d.seedB,
    opens_at: d.opensAt.toISOString(),
    closes_at: d.closesAt.toISOString(),
  }));
  return `
create temp table t_ids on commit drop as
  select id, row_number() over (order by id) as seed from (select id from public.perfumes order by id limit 16) x;
select public.cup_create('${week}',
  (select jsonb_agg(jsonb_build_object('perfume_id', id, 'seed', seed)) from t_ids),
  (select jsonb_agg(jsonb_build_object(
      'round', d->'round', 'slot', d->'slot',
      'a', (select id from t_ids where seed = (d->>'seedA')::int),
      'b', (select id from t_ids where seed = (d->>'seedB')::int),
      'opens_at', d->'opens_at', 'closes_at', d->'closes_at'))
   from jsonb_array_elements('${JSON.stringify(duels)}'::jsonb) d)) \\gset cup_
`;
}
const users = `
insert into auth.users (id, email) values ('${U1}', 'cup-1@example.invalid'), ('${U2}', 'cup-2@example.invalid');
insert into public.profiles (id, username) values ('${U1}', 'cup_test_1'), ('${U2}', 'cup_test_2');
update public.profiles set rank_points = 40, chests_available = 1, chest_wins = 2, wins = 3, battles = 4 where id in ('${U1}', '${U2}');
`;
/** Oslo local time in the test week: day 0 = Monday. */
const at = (day: number, hh = 0, mm = 30) => new Date(startOfDay(addDays(WEEK, day)).getTime() + hh * H + mm * 60_000).toISOString();
const advance = (iso: string) => `select public.cup_advance('${iso}', ${CUP_WEEK_BONUS_XP}, ${CUP_BONUS_MIN_DAYS}, '${CUP.timeZone}');`;
const duel = (round: number, slot: number) => `(select id from public.cup_duels where cup_id = :cup_cup_create and round = ${round} and slot = ${slot})`;
const seedOf = (col: string) => `(select seed from t_ids where id = ${col})`;
/** One line per duel: "round.slot status seedA-seedB winnerSeed". */
const snapshot = `
select '#' || string_agg(format('%s.%s %s %s-%s %s', d.round, d.slot, d.status,
  coalesce(${seedOf("d.perfume_a_id")}::text, '?'), coalesce(${seedOf("d.perfume_b_id")}::text, '?'),
  coalesce(${seedOf("d.winner_id")}::text, '-')), ' | ' order by d.round, d.slot)
from public.cup_duels d where d.cup_id = :cup_cup_create;`;
const tx = (body: string) => psql(`begin;\n${createCup()}\n${body}\nrollback;\n`);
const vote = (uid: string, round: number, slot: number, choice: "a" | "b") =>
  `select '#' || public.cup_vote('${uid}', ${duel(round, slot)}, '${choice}', ${CUP_XP_PER_VOTE})::text;`;

describe.skipIf(!up)("Crown Cup in the database (injected clock)", () => {
  it("creates a cup once, and advances all 15 duels through the week", () => {
    const out = tx(`
      select '#' || (public.cup_create('${WEEK}', '[]', '[]') = :cup_cup_create);
      select '#' || public.cup_advance('${at(-1, 23)}', 25, 5, 'Europe/Oslo')::text;
      ${snapshot}
      ${advance(at(0))}
      ${snapshot}
      -- Monday's votes: duel 1 a wins, duel 2 b wins, duel 3 tie, duel 4 no votes.
      update public.cup_duels set votes_a = 5, votes_b = 3 where id = ${duel(1, 1)};
      update public.cup_duels set votes_a = 1, votes_b = 9 where id = ${duel(1, 2)};
      update public.cup_duels set votes_a = 4, votes_b = 4 where id = ${duel(1, 3)};
      ${advance(at(0, 23, 59))}
      ${snapshot}
      ${advance(at(1, 0, 0))}
      ${snapshot}
      ${advance(at(1, 0, 0))}
      ${snapshot}
      ${advance(at(2))}
      ${advance(at(3))}
      ${advance(at(4))}
      ${advance(at(5))}
      ${snapshot}
      ${advance(at(6))}
      ${snapshot}
      ${advance(at(7, 0, 0))}
      ${snapshot}
      select '#' || status || ' ' || ${seedOf("champion_id")} from public.cups where id = :cup_cup_create;
    `);
    const [sameId, beforeMonday, sundayBefore, mon, monLate, tue, tueAgain, sat, sun, nextMon, cup] = out;
    expect(sameId).toBe("true");
    // Sunday evening before: nothing open yet.
    expect(beforeMonday).toContain('"opened": 0');
    expect(sundayBefore.split(" | ").every((d) => d.includes(" scheduled "))).toBe(true);
    // Monday 00:30: R16 duels 1–4 open, the rest scheduled; later rounds wait for winners.
    expect(mon).toMatch(/^1\.1 open 1-16 - \| 1\.2 open 8-9 - \| 1\.3 open 5-12 - \| 1\.4 open 4-13 - \| 1\.5 scheduled 3-14 -/);
    expect(mon).toContain("2.1 scheduled ?-? -");
    // Monday 23:59: still open.
    expect(monLate).toBe(mon);
    // Tuesday 00:00: Monday's duels closed. 5–3 → seed 1; 1–9 → seed 9; 4–4 tie → seed 5 (higher seed); 0–0 → seed 4.
    expect(tue).toMatch(/1\.1 closed 1-16 1 \| 1\.2 closed 8-9 9 \| 1\.3 closed 5-12 5 \| 1\.4 closed 4-13 4 \| 1\.5 open 3-14 -/);
    expect(tue).toContain("2.1 scheduled 1-9 -");
    expect(tue).toContain("2.2 scheduled 5-4 -");
    // Running advance again changes nothing.
    expect(tueAgain).toBe(tue);
    // Saturday: R16 and QF closed (no votes → higher seed), SF1 closed, SF2 open.
    expect(sat).toContain("2.3 closed 3-6 3");
    expect(sat).toContain("2.4 closed 7-2 2");
    expect(sat).toContain("3.1 closed 1-4 1");
    expect(sat).toContain("3.2 open 3-2 -");
    expect(sat).toContain("4.1 scheduled 1-? -");
    // Sunday: the final is open; next Monday 00:00 it closes and the cup is finished.
    expect(sun).toContain("4.1 open 1-2 -");
    expect(nextMon.split(" | ").every((d) => d.includes(" closed "))).toBe(true);
    expect(nextMon.split(" | ")).toHaveLength(15);
    expect(cup).toBe("finished 1");
  });

  it("catches up several days at once after a long gap", () => {
    const [snap] = tx(`${advance(at(4, 12))}\n${snapshot}`);
    expect(snap).toContain("2.4 closed 7-2 2");
    expect(snap).toContain("3.1 open 1-4 -");
  });

  it("allows one vote per player per duel, gives 5 XP and touches nothing else", () => {
    const out = tx(`
      ${users}
      ${advance(at(0))}
      ${vote(U1, 1, 1, "b")}
      ${vote(U2, 1, 1, "a")}
      do $$ begin perform public.cup_vote('${U1}', (select id from public.cup_duels where cup_id = (select id from public.cups where week_start = '${WEEK}') and round = 1 and slot = 1), 'a', 5);
        raise exception 'second vote accepted';
      exception when others then if sqlerrm not like 'You have already voted%' then raise; end if; end $$;
      select '#' || votes_a || '-' || votes_b from public.cup_duels where id = ${duel(1, 1)};
      select '#' || string_agg(format('%s %s %s %s %s %s %s', username, xp, rank_points, chests_available, chest_wins, wins, battles), ' | ' order by username)
        from public.profiles where id in ('${U1}', '${U2}');
      select '#' || choice from public.cup_votes where user_id = '${U1}';
    `);
    expect(JSON.parse(out[0])).toMatchObject({ choice: "b", xp: 5 });
    expect(out[2]).toBe("1-1");
    expect(out[3]).toBe("cup_test_1 5 40 1 2 3 4 | cup_test_2 5 40 1 2 3 4");
    expect(out[4]).toBe("b");
  });

  it("refuses votes on duels that are not open", () => {
    const out = tx(`
      ${users}
      ${advance(at(0))}
      do $$ begin perform public.cup_vote('${U1}', (select id from public.cup_duels where cup_id = (select id from public.cups where week_start = '${WEEK}') and round = 1 and slot = 5), 'a', 5);
        raise exception 'vote on a scheduled duel accepted';
      exception when others then if sqlerrm not like 'This duel is not open%' then raise; end if; end $$;
      select '#ok';
    `);
    expect(out).toEqual(["ok"]);
  });

  it("gives the weekly bonus and badge for 5 of 7 days, nothing extra for 4", () => {
    const days: [number, number, number][] = [
      [0, 1, 1],
      [1, 1, 5],
      [2, 2, 1],
      [3, 2, 3],
      [4, 3, 1],
    ];
    let body = `${users}\n`;
    days.forEach(([day, round, slot], i) => {
      body += `${advance(at(day))}\n${vote(U1, round, slot, "a")}\n`;
      if (i < 4) body += `${vote(U2, round, slot, "b")}\n`;
    });
    body += `${advance(at(7, 0, 1))}\n${advance(at(7, 0, 2))}\n`;
    body += `select '#' || string_agg(format('%s %s %s', username, xp, rank_points), ' | ' order by username) from public.profiles where id in ('${U1}', '${U2}');\n`;
    body += `select '#' || coalesce(string_agg(format('%s %s', user_id, days), ','), 'none') from public.cup_rewards where cup_id = :cup_cup_create;\n`;
    const out = tx(body);
    const votes = out.slice(-2);
    expect(votes[0]).toBe(`cup_test_1 ${5 * 5 + 25} 40 | cup_test_2 ${4 * 5} 40`);
    expect(votes[1]).toBe(`${U1} 5`);
  });

  it("keeps vote totals out of reach of players", () => {
    const out = tx(`
      set local role authenticated;
      do $$ begin perform votes_a from public.cup_duels limit 1; raise exception 'totals readable';
      exception when insufficient_privilege then null; end $$;
      select '#' || count(*) from public.cup_duels where cup_id = :cup_cup_create;
    `);
    expect(out).toEqual(["15"]);
  });

  it("two votes from the same player at the same moment count once", async () => {
    const run = promisify(execFile);
    const week = "2091-01-01";
    const setup = `${createCup(week).replace("on commit drop", "")}
      insert into auth.users (id, email) values ('${U1}', 'cup-1@example.invalid');
      insert into public.profiles (id, username) values ('${U1}', 'cup_test_1');
      select public.cup_advance('${startOfDay(week).toISOString()}', 25, 5, 'Europe/Oslo');`;
    const cleanup = `delete from public.cups where week_start = '${week}'; delete from auth.users where id = '${U1}';`;
    psql(cleanup);
    psql(setup);
    try {
      const d = `(select id from public.cup_duels where cup_id = (select id from public.cups where week_start = '${week}') and round = 1 and slot = 1)`;
      const call = (choice: string, hold: number) =>
        run("docker", ["exec", "-i", DB, "psql", "-U", "postgres", "-tAq", "-c", `begin; select public.cup_vote('${U1}', ${d}, '${choice}', 5); select pg_sleep(${hold}); commit;`])
          .then(() => "ok")
          .catch((e: { stderr?: string }) => (e.stderr?.includes("already voted") ? "already" : `error: ${e.stderr}`));
      const results = await Promise.all([call("a", 1), new Promise((r) => setTimeout(r, 150)).then(() => call("b", 0))]);
      expect([...results].sort()).toEqual(["already", "ok"]);
      const [totals] = psql(`select '#' || votes_a || '-' || votes_b from public.cup_duels where id = ${d};`);
      expect(totals).toBe("1-0");
      const [xp] = psql(`select '#' || xp from public.profiles where id = '${U1}';`);
      expect(xp).toBe("5");
    } finally {
      psql(cleanup);
    }
  });
});
