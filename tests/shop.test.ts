import { describe, expect, it } from "vitest";
import { execFile, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { DEFAULT_CARD, GOLD, SHOP_ITEMS, itemsOf, shopItem } from "@/config/shop";
import { RANKS, RARITIES } from "@/config/game";
import { buyError, equipError, itemAction, memberItemFor, shopMonth, type ShopState } from "@/lib/shop/rules";
import { CARD_THEMES } from "@/lib/shop/cardThemes";

// Frame.tsx imports a CSS module; read the frame ids from the source instead.
const frameSource = readFileSync("components/shop/Frame.tsx", "utf8");
const MIGRATION = readFileSync("supabase/migrations/0012_shop.sql", "utf8");
const DEC = new Date("2026-12-12T12:00:00Z");

const state = (over: Partial<ShopState> = {}): ShopState => ({
  signedIn: true,
  gold: 0,
  premium: false,
  owned: new Set(),
  equipped: { frame: null, card: null },
  ...over,
});

describe("shop config", () => {
  it("has the seven frames and six card designs from the design, with unique ids", () => {
    expect(itemsOf("frame").map((i) => [i.name, i.tier, i.price])).toEqual([
      ["Gold Classic", "common", 100],
      ["Rose Pearl", "rare", 350],
      ["Obsidian", "rare", 400],
      ["Laurel Wreath", "epic", 900],
      ["Sapphire Halo", "epic", 1100],
      ["Crown Halo", "legendary", 2000],
      ["Aurora Gold", "legendary", 0],
    ]);
    expect(itemsOf("card").map((i) => [i.name, i.tier, i.price])).toEqual([
      ["Noir", "common", 0],
      ["Ivory", "rare", 250],
      ["Velvet Rose", "rare", 400],
      ["Emerald", "epic", 800],
      ["Midnight", "epic", 900],
      ["Gold Foil", "legendary", 1800],
    ]);
    expect(new Set(SHOP_ITEMS.map((i) => i.id)).size).toBe(SHOP_ITEMS.length);
    for (const i of SHOP_ITEMS) expect(i.id).toMatch(/^[a-z0-9-]{1,40}$/);
  });

  it("only the members' item is Premium-only, and only Noir is free by default", () => {
    expect(SHOP_ITEMS.filter((i) => i.premiumOnly).map((i) => i.id)).toEqual(["aurora-gold"]);
    expect(SHOP_ITEMS.filter((i) => i.isDefault).map((i) => i.id)).toEqual([DEFAULT_CARD]);
    for (const i of SHOP_ITEMS) if (!i.premiumOnly && !i.isDefault) expect(i.price).toBeGreaterThan(0);
  });

  it("every frame has artwork and every card design has colours", () => {
    for (const f of itemsOf("frame")) expect(frameSource).toMatch(new RegExp(`(?:"${f.id}"|\\b${f.id}): \\(id, small\\)`));
    for (const c of itemsOf("card")) expect(CARD_THEMES[c.id]).toBeTruthy();
  });

  it("Gold amounts match the database and the rank thresholds match config", () => {
    expect(GOLD.duplicate).toEqual({ common: 5, rare: 12, epic: 30, legendary: 75 });
    for (const r of RARITIES) expect(MIGRATION).toContain(`when '${r}' then ${GOLD.duplicate[r]}`);
    expect(MIGRATION).toContain(`when 'cup_vote' then ${GOLD.cupVote}`);
    expect(MIGRATION).toContain(`when 'crown_voter' then ${GOLD.crownVoter}`);
    expect(MIGRATION).toContain(`when 'rank_up' then ${GOLD.rankUp}`);
    const sqlRanks = RANKS.filter((r) => r.minPoints > 0).map((r) => `('${r.id}', ${r.minPoints})`).join(", ");
    expect(MIGRATION).toContain(sqlRanks);
  });

  it("the Shop never touches game balance: no battle, chest, odds, XP or rank writes", () => {
    const code = MIGRATION.replace(/--.*$/gm, "");
    expect(code).not.toMatch(/\bxp\s*=|rank_points\s*=|chests_available|CHEST_ODDS|update public\.profiles|update public\.collection/i);
    expect(code).not.toMatch(/create or replace function public\.(open_chest|cup_vote|cup_advance|cast_vote)\b/);
  });
});

describe("members' item of the month", () => {
  it("uses Oslo months", () => {
    expect(shopMonth(new Date("2026-11-30T23:30:00Z"))).toBe("2026-12");
    expect(memberItemFor(DEC)?.id).toBe("aurora-gold");
    expect(memberItemFor(new Date("2026-11-15T12:00:00Z"))).toBeNull();
  });

  it("rotates to the newest item whose month has started", () => {
    const items = [
      { id: "a", type: "frame" as const, name: "A", tier: "epic" as const, price: 0, premiumOnly: true, month: "2026-12" },
      { id: "b", type: "frame" as const, name: "B", tier: "epic" as const, price: 0, premiumOnly: true, month: "2027-01" },
    ];
    expect(memberItemFor(DEC, items)?.id).toBe("a");
    expect(memberItemFor(new Date("2027-01-02T12:00:00Z"), items)?.id).toBe("b");
  });
});

describe("buying rules", () => {
  it("allows a purchase with enough Gold", () => {
    expect(buyError("rose-pearl", state({ gold: 350 }), DEC)).toBeNull();
    expect(itemAction(shopItem("rose-pearl")!, state({ gold: 1000 }), DEC)).toEqual({ kind: "buy" });
  });

  it("refuses with too little Gold and says how much is missing", () => {
    expect(buyError("crown-halo", state({ gold: 1999 }), DEC)).toBe("not_enough");
    expect(itemAction(shopItem("crown-halo")!, state({ gold: 1500 }), DEC)).toEqual({ kind: "need_more", missing: 500 });
  });

  it("refuses an item you already own (so a second tap can't buy twice)", () => {
    const s = state({ gold: 5000, owned: new Set(["obsidian"]) });
    expect(buyError("obsidian", s, DEC)).toBe("owned");
    expect(itemAction(shopItem("obsidian")!, s, DEC)).toEqual({ kind: "equip" });
  });

  it("refuses the members' item without Premium, and lets members claim it for free", () => {
    expect(buyError("aurora-gold", state({ gold: 99999 }), DEC)).toBe("premium_only");
    expect(itemAction(shopItem("aurora-gold")!, state(), DEC)).toEqual({ kind: "go_premium" });
    expect(buyError("aurora-gold", state({ premium: true }), DEC)).toBeNull();
    expect(itemAction(shopItem("aurora-gold")!, state({ premium: true }), DEC)).toEqual({ kind: "claim" });
    expect(buyError("aurora-gold", state({ premium: true }), new Date("2026-11-15T12:00:00Z"))).toBe("not_offered");
  });

  it("a claimed members' item stays yours after Premium ends", () => {
    const s = state({ premium: false, owned: new Set(["aurora-gold"]) });
    expect(itemAction(shopItem("aurora-gold")!, s, DEC)).toEqual({ kind: "equip" });
    expect(equipError("frame", "aurora-gold", s.owned)).toBeNull();
  });

  it("refuses unknown items and the free default", () => {
    expect(buyError("diamond-chest", state({ gold: 9999 }), DEC)).toBe("unknown_item");
    expect(buyError("noir", state({ gold: 9999 }), DEC)).toBe("unknown_item");
  });

  it("guests can look but must sign in", () => {
    expect(buyError("ivory", state({ signedIn: false }), DEC)).toBe("auth");
    expect(itemAction(shopItem("ivory")!, state({ signedIn: false }), DEC)).toEqual({ kind: "sign_in" });
  });

  it("equip works only on things you own, in the right slot", () => {
    expect(equipError("frame", "crown-halo", new Set())).toBe("not_owned");
    expect(equipError("frame", "crown-halo", new Set(["crown-halo"]))).toBeNull();
    expect(equipError("card", "crown-halo", new Set(["crown-halo"]))).toBe("unknown_item");
    expect(equipError("card", "noir", new Set())).toBeNull();
    expect(equipError("frame", null, new Set())).toBeNull();
  });

  it("a new player starts with 0 Gold, no frame and the Noir card equipped", () => {
    const s = state();
    expect(itemAction(shopItem("noir")!, s, DEC)).toEqual({ kind: "equipped" });
    expect(itemAction(shopItem("gold-classic")!, s, DEC)).toEqual({ kind: "need_more", missing: 100 });
  });
});

// ---------------------------------------------------------------------------------------------
// Against the local Supabase database (Docker). Each case runs in a rolled-back transaction;
// the concurrency cases commit and clean up after themselves. Skipped when the DB is not running.
const DB = "supabase_db_scent-crown";
function dbUp() {
  try {
    const out = execFileSync("docker", ["exec", DB, "psql", "-U", "postgres", "-tAc", "select to_regprocedure('public.shop_buy(uuid,text,text,integer,boolean)') is not null"], {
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

const U = "00000000-0000-4000-8000-00000005e001";
const user = `
insert into auth.users (id, email) values ('${U}', 'shop-1@example.invalid');
insert into public.profiles (id, username) values ('${U}', 'shop_test_1');`;
const tx = (body: string) => psql(`begin;\n${user}\n${body}\nrollback;\n`);
const credit = (n: number, ref = "seed") => `select public.gold_credit('${U}', ${n}, 'dev', '${ref}');`;
const buy = (id: string) => {
  const i = shopItem(id)!;
  return `public.shop_buy('${U}', '${i.id}', '${i.type}', ${i.price}, ${i.premiumOnly})`;
};
/** Runs a call and prints "ok", or its error hint (or SQLSTATE), without aborting the transaction. */
const hintOf = (call: string) => `
create or replace function pg_temp.try() returns text language plpgsql as $f$
begin perform ${call}; return 'ok'; exception when others then
  declare h text; begin get stacked diagnostics h = pg_exception_hint; return coalesce(nullif(h, ''), sqlstate); end;
end $f$;
select '#' || pg_temp.try();`;
const balance = `select '#' || coalesce((select balance from public.gold_wallets where user_id = '${U}'), 0);`;
const owned = `select '#' || coalesce(string_agg(item_id || ':' || source || ':' || price, ',' order by item_id), '-') from public.shop_owned where user_id = '${U}';`;

describe.skipIf(!up)("Shop in the database", () => {
  it("buys with enough Gold: takes the price once, hands over the item, logs it", () => {
    const out = tx(`${credit(500)}
      select '#' || ((${buy("rose-pearl")})->>'gold');
      ${balance} ${owned}
      select '#' || string_agg(delta || ' ' || reason || ' ' || ref, ',' order by id) from public.gold_ledger where user_id = '${U}';`);
    expect(out).toEqual(["150", "150", "rose-pearl:gold:350", "500 dev seed,-350 purchase item:rose-pearl"]);
  });

  it("refuses with too little Gold and changes nothing", () => {
    const out = tx(`${credit(1999)} ${hintOf(buy("crown-halo"))} ${balance} ${owned}`);
    expect(out).toEqual(["not_enough", "1999", "-"]);
  });

  it("refuses an item already owned: a double tap is charged once", () => {
    const out = tx(`${credit(1000)} select ${buy("obsidian")}; ${hintOf(buy("obsidian"))} ${balance}`);
    expect(out).toEqual(["owned", "600"]);
  });

  it("refuses the members' item without Premium; with Premium it is free and kept", () => {
    const out = tx(`${credit(5000)} ${hintOf(buy("aurora-gold"))}
      insert into public.subscriptions (user_id, status, current_period_end) values ('${U}', 'active', now() + interval '30 days');
      ${hintOf(buy("aurora-gold"))} ${balance} ${owned}
      update public.subscriptions set status = 'canceled' where user_id = '${U}';
      ${owned}`);
    expect(out).toEqual(["premium_only", "ok", "5000", "aurora-gold:member:0", "aurora-gold:member:0"]);
  });

  it("pays each source once (idempotent payouts)", () => {
    const out = tx(`
      select '#' || public.gold_credit('${U}', 50, 'crown_voter', 'cup:1');
      select '#' || public.gold_credit('${U}', 50, 'crown_voter', 'cup:1');
      ${balance}`);
    expect(out).toEqual(["true", "false", "50"]);
  });

  it("pays Gold for duplicates, Crown Cup votes, Crown Voter weeks and new ranks, without touching XP", () => {
    const out = tx(`
      insert into public.chest_opens (user_id, perfume_id, rarity, duplicate, xp_gained)
        select '${U}', id, 'epic', true, 60 from public.perfumes limit 1;
      insert into public.chest_opens (user_id, perfume_id, rarity, duplicate, xp_gained)
        select '${U}', id, 'legendary', false, 0 from public.perfumes limit 1;
      ${balance}
      insert into public.cups (week_start) values ('2093-01-05');
      insert into public.cup_duels (cup_id, round, slot, perfume_a_id, perfume_b_id, opens_at, closes_at, status)
        select (select id from public.cups where week_start = '2093-01-05'), 1, 1,
               (select id from public.perfumes order by id limit 1), (select id from public.perfumes order by id offset 1 limit 1),
               now() - interval '1 hour', now() + interval '1 hour', 'open';
      select public.cup_vote('${U}', (select id from public.cup_duels where cup_id = (select id from public.cups where week_start = '2093-01-05')), 'a', 5);
      ${balance}
      insert into public.cup_rewards (cup_id, user_id, days, xp) select id, '${U}', 5, 25 from public.cups where week_start = '2093-01-05';
      ${balance}
      update public.profiles set rank_points = 450 where id = '${U}';
      ${balance}
      update public.profiles set rank_points = 50 where id = '${U}';
      update public.profiles set rank_points = 450 where id = '${U}';
      ${balance}
      select '#' || xp from public.profiles where id = '${U}';`);
    expect(out).toEqual([
      String(GOLD.duplicate.epic),
      String(GOLD.duplicate.epic + GOLD.cupVote),
      String(GOLD.duplicate.epic + GOLD.cupVote + GOLD.crownVoter),
      String(GOLD.duplicate.epic + GOLD.cupVote + GOLD.crownVoter + 2 * GOLD.rankUp),
      String(GOLD.duplicate.epic + GOLD.cupVote + GOLD.crownVoter + 2 * GOLD.rankUp),
      "5", // the vote's XP only: Gold never adds XP
    ]);
  });

  it("equip works only on owned items; players can't write Gold or items themselves", () => {
    const asUser = `set local role authenticated; set local request.jwt.claims = '{"sub":"${U}","role":"authenticated"}';`;
    const out = tx(`${credit(1000)} select ${buy("gold-classic")};
      ${asUser}
      ${hintOf("public.shop_equip('frame', 'crown-halo')")}
      ${hintOf("public.shop_equip('card', 'gold-classic')")}
      ${hintOf("public.shop_equip('frame', 'gold-classic')")}
      ${hintOf("public.shop_equip('card', 'noir')")}
      select '#' || coalesce(frame, '-') || ' ' || coalesce(card, 'noir') from public.shop_equipped where user_id = '${U}';
      ${hintOf(`public.gold_credit('${U}', 100000, 'dev', 'x')`)}
      ${hintOf(`public.shop_buy('${U}', 'crown-halo', 'frame', 0, false)`)}
      create or replace function pg_temp.w() returns text language plpgsql as $f$
      begin update public.gold_wallets set balance = 99999 where user_id = '${U}'; return 'ok';
      exception when insufficient_privilege then return 'denied'; end $f$;
      select '#' || pg_temp.w();`);
    expect(out).toEqual(["not_owned", "not_owned", "ok", "ok", "gold-classic noir", "42501", "42501", "denied"]);
  });

  describe("concurrent requests (committed data)", () => {
    const run = promisify(execFile);
    const cleanup = `delete from auth.users where id = '${U}';`;
    const call = (sql: string) =>
      run("docker", ["exec", "-i", DB, "psql", "-U", "postgres", "-tAq", "-c", `begin; select ${sql}; select pg_sleep(0.4); commit;`])
        .then(() => "ok")
        .catch((e: { stderr?: string }) => (/already own|duplicate key/.test(e.stderr ?? "") ? "owned" : /Not enough/.test(e.stderr ?? "") ? "not_enough" : `error: ${e.stderr}`));

    it("two buys of the same item at once: one succeeds, Gold is taken once", async () => {
      psql(cleanup);
      psql(`${user} ${credit(1000)}`);
      try {
        const results = await Promise.all([call(buy("obsidian")), call(buy("obsidian")), call(buy("obsidian"))]);
        expect([...results].sort()).toEqual(["ok", "owned", "owned"]);
        expect(psql(`${balance} ${owned}`)).toEqual(["600", "obsidian:gold:400"]);
      } finally {
        psql(cleanup);
      }
    });

    it("two different buys that only one balance covers: one fails, the balance never goes negative", async () => {
      psql(cleanup);
      psql(`${user} ${credit(1000)}`);
      try {
        const results = await Promise.all([call(buy("laurel-wreath")), call(buy("midnight"))]);
        expect([...results].sort()).toEqual(["not_enough", "ok"]);
        const [bal] = psql(balance);
        expect(["100"]).toContain(bal);
        expect(Number(bal)).toBeGreaterThanOrEqual(0);
      } finally {
        psql(cleanup);
      }
    });
  });
});
