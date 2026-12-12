import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import { CHEST_ODDS, DUPLICATE_XP } from "@/config/game";
import { PREMIUM_GIFT_COUNT, PREMIUM_GIFT_RARITY } from "@/config/premium";
import { giftTargetForEvent } from "@/lib/premium/webhook";

const ev = (type: string, object: unknown) => ({ id: "evt_1", type, data: { object } }) as unknown as Stripe.Event;
const paidCheckout = (over: Record<string, unknown> = {}) =>
  ev("checkout.session.completed", {
    id: "cs_1",
    mode: "subscription",
    status: "complete",
    payment_status: "paid",
    client_reference_id: "u1",
    customer: "cus_1",
    subscription: "sub_1",
    metadata: { user_id: "u1", consent: "adult" },
    ...over,
  });
const subEvent = (type: string, status: string) =>
  ev(type, {
    id: "sub_1",
    customer: "cus_1",
    status,
    cancel_at_period_end: false,
    metadata: { user_id: "u1" },
    items: { data: [{ price: { id: "price_y" }, current_period_end: 1_900_000_000 }] },
  });

describe("welcome gift config", () => {
  it("is one guaranteed Legendary, worth the normal Legendary duplicate XP if all are owned", () => {
    expect(PREMIUM_GIFT_RARITY).toBe("legendary");
    expect(PREMIUM_GIFT_COUNT).toBe(1);
    expect(DUPLICATE_XP[PREMIUM_GIFT_RARITY]).toBe(150);
  });
});

describe("welcome gift: only after a confirmed payment", () => {
  it("a paid checkout or an active subscription confirms the payment", () => {
    expect(giftTargetForEvent(paidCheckout())).toEqual({ userId: "u1", customerId: "cus_1", ref: "cs_1" });
    expect(giftTargetForEvent(subEvent("customer.subscription.updated", "active"))).toEqual({ userId: "u1", customerId: "cus_1", ref: "sub_1" });
    expect(giftTargetForEvent(subEvent("customer.subscription.created", "active"))?.userId).toBe("u1");
  });

  it.each([
    ["unpaid checkout", paidCheckout({ payment_status: "unpaid" })],
    ["open checkout", paidCheckout({ status: "open" })],
    ["one-off payment checkout", paidCheckout({ mode: "payment" })],
    ["incomplete subscription", subEvent("customer.subscription.created", "incomplete")],
    ["trialing subscription", subEvent("customer.subscription.updated", "trialing")],
    ["past_due subscription", subEvent("customer.subscription.updated", "past_due")],
    ["unpaid subscription", subEvent("customer.subscription.updated", "unpaid")],
    ["cancelled subscription", subEvent("customer.subscription.deleted", "canceled")],
    ["failed invoice", ev("invoice.payment_failed", { id: "in_1", customer: "cus_1" })],
    ["refund", ev("charge.refunded", { id: "ch_1", customer: "cus_1" })],
  ])("an unconfirmed payment grants nothing: %s", (_, event) => {
    expect(giftTargetForEvent(event)).toBeNull();
  });
});

// The webhook route with Stripe and the database replaced by fakes.
const rpc = vi.fn();
let incoming: Stripe.Event;
vi.mock("server-only", () => ({}));
vi.mock("@/lib/premium/stripe", () => ({
  stripe: () => ({ webhooks: { constructEventAsync: async () => incoming } }),
  stripeConfigured: () => true,
}));
vi.mock("@/lib/premium/prices", () => ({ getPriceLabels: async () => ({ monthly: "$4.99", yearly: "$39.99" }) }));
vi.mock("@/lib/perfumes/catalog", () => ({ getPerfumes: async () => [] }));
vi.mock("@/lib/supabase/server", () => {
  const chain = { upsert: async () => ({ error: null }), update: () => ({ eq: async () => ({ error: null }) }) };
  return { supabaseAdmin: () => ({ from: () => chain, rpc }) };
});

async function postWebhook(event: Stripe.Event) {
  incoming = event;
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_placeholder";
  const { POST } = await import("@/app/api/stripe/webhook/route");
  return POST(new Request("http://localhost/api/stripe/webhook", { method: "POST", body: "{}", headers: { "stripe-signature": "t=1,v1=x" } }));
}

describe("webhook route", () => {
  beforeEach(() => rpc.mockReset());

  it("grants the gift after a confirmed payment, with the gift config", async () => {
    rpc.mockResolvedValue({ data: { status: "granted" }, error: null });
    const res = await postWebhook(paidCheckout());
    expect(res.status).toBe(200);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("grant_premium_gift", {
      p_uid: "u1",
      p_rarity: "legendary",
      p_count: 1,
      p_dup_xp: 150,
      p_ref: "cs_1",
    });
  });

  it("a repeated webhook is answered without error (the database refuses a second gift)", async () => {
    rpc.mockResolvedValueOnce({ data: { status: "granted" }, error: null });
    rpc.mockResolvedValueOnce({ data: { status: "already_claimed" }, error: null });
    expect((await postWebhook(paidCheckout())).status).toBe(200);
    expect((await postWebhook(paidCheckout())).status).toBe(200);
  });

  it("does not try to grant anything for an unconfirmed payment", async () => {
    for (const e of [paidCheckout({ payment_status: "unpaid" }), subEvent("customer.subscription.updated", "incomplete"), subEvent("customer.subscription.deleted", "canceled")]) {
      expect((await postWebhook(e)).status).toBe(200);
    }
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("the gift never touches chests, odds, rarity or rank", () => {
  const sql = readFileSync("supabase/migrations/0010_premium_gift.sql", "utf8");
  const body = sql.slice(sql.indexOf("create or replace function public.grant_premium_gift"), sql.indexOf("revoke all on function public.grant_premium_gift"));

  it("writes no chest, battle or rank columns and does not change open_chest", () => {
    expect(body.length).toBeGreaterThan(500);
    expect(body).not.toMatch(/chests_available|chests_today|chest_wins|chest_opens|rank_points|wins|battles|elo/);
    expect(sql).not.toMatch(/function public\.open_chest|update public\.perfumes|alter table public\.perfumes/);
    expect(CHEST_ODDS).toEqual({ common: 60, rare: 25, epic: 11, legendary: 4 });
  });

  it("only the service role (the server) can grant it", () => {
    expect(sql).toMatch(/revoke all on function public\.grant_premium_gift\([^)]*\) from public, anon, authenticated;/);
    expect(sql).toMatch(/grant execute on function public\.grant_premium_gift\([^)]*\) to service_role;/);
  });
});

// ---------------------------------------------------------------------------------------------
// Against the local Supabase database (Docker). Every case runs in a transaction that is rolled
// back, so nothing is left behind. Skipped when the local database is not running.
const DB = "supabase_db_scent-crown";
function dbUp() {
  try {
    const out = execFileSync(
      "docker",
      ["exec", DB, "psql", "-U", "postgres", "-tAc", "select to_regprocedure('public.grant_premium_gift(uuid,public.rarity,integer,integer,text)') is not null"],
      { stdio: ["ignore", "pipe", "ignore"] },
    );
    return out.toString().trim() === "t";
  } catch {
    return false;
  }
}
const UID = "00000000-0000-4000-8000-000000000917";
const setup = `
insert into auth.users (id, email) values ('${UID}', 'gift-test@example.invalid');
insert into public.profiles (id, username) values ('${UID}', 'gift_test_user');
update public.profiles set chests_available = 2, chest_wins = 1, chests_today = 1, rank_points = 40, xp = 5 where id = '${UID}';
`;
const grant = (ref: string) => `select '#' || public.grant_premium_gift('${UID}', 'legendary', 1, 150, '${ref}')::text;`;

/** Runs the script in a rolled-back transaction; returns the lines that start with '#'. */
function run(script: string): string[] {
  const out = execFileSync("docker", ["exec", "-i", DB, "psql", "-U", "postgres", "-tAq", "-v", "ON_ERROR_STOP=1"], {
    input: `begin;\n${setup}\n${script}\nrollback;\n`,
    stdio: ["pipe", "pipe", "pipe"],
  }).toString();
  return out
    .split("\n")
    .filter((l) => l.startsWith("#"))
    .map((l) => l.slice(1));
}
const state = `
select '#' || json_build_object(
  'claimed', premium_gift_claimed, 'xp', xp, 'chests_available', chests_available, 'chest_wins', chest_wins,
  'chests_today', chests_today, 'rank_points', rank_points,
  'rows', (select count(*) from public.collection where user_id = '${UID}'),
  'gift_rows', (select count(*) from public.collection where user_id = '${UID}' and source = 'premium_gift'),
  'legendary_gift', (select bool_and(p.rarity = 'legendary') from public.collection c join public.perfumes p on p.id = c.perfume_id where c.user_id = '${UID}' and c.source = 'premium_gift'),
  'gifts', (select count(*) from public.premium_gifts where user_id = '${UID}')
)::text from public.profiles where id = '${UID}';`;

describe.skipIf(!dbUp())("grant_premium_gift in the database", () => {
  it("grants one Legendary the user does not own, once, and leaves chests and rank alone", () => {
    const [first, after] = run(grant("cs_a") + state);
    expect(JSON.parse(first)).toMatchObject({ status: "granted", items: [{ rarity: "legendary", duplicate: false, xp_gained: 0 }] });
    expect(JSON.parse(after)).toEqual({
      claimed: true,
      xp: 5,
      chests_available: 2,
      chest_wins: 1,
      chests_today: 1,
      rank_points: 40,
      rows: 1,
      gift_rows: 1,
      legendary_gift: true,
      gifts: 1,
    });
  });

  it("a repeated webhook or a double click does not grant it twice", () => {
    const [a, b, c, after] = run(grant("cs_a") + grant("cs_a") + grant("sub_a") + state);
    expect(JSON.parse(a).status).toBe("granted");
    expect(JSON.parse(b).status).toBe("already_claimed");
    expect(JSON.parse(c).status).toBe("already_claimed");
    expect(JSON.parse(after)).toMatchObject({ rows: 1, gift_rows: 1, gifts: 1, xp: 5 });
  });

  it("cancelling and subscribing again never gives another one, even if the profile flag were reset", () => {
    const [a, b, after] = run(
      grant("sub_first") +
        `insert into public.subscriptions (user_id, status) values ('${UID}', 'canceled');
         update public.subscriptions set status = 'active', stripe_subscription_id = 'sub_second' where user_id = '${UID}';
         update public.profiles set premium_gift_claimed = false where id = '${UID}';` +
        grant("sub_second") +
        state,
    );
    expect(JSON.parse(a).status).toBe("granted");
    expect(JSON.parse(b).status).toBe("already_claimed");
    expect(JSON.parse(after)).toMatchObject({ rows: 1, gift_rows: 1, gifts: 1 });
  });

  it("a user who owns every Legendary gets +150 XP instead, as a duplicate", () => {
    const [res, after, copies] = run(
      `insert into public.collection (user_id, perfume_id)
         select '${UID}', id from public.perfumes where chest_eligible and rarity = 'legendary';` +
        grant("cs_b") +
        state +
        `select '#' || count(*) from public.collection where user_id = '${UID}' and copies = 2;`,
    );
    expect(JSON.parse(res)).toMatchObject({ status: "granted", items: [{ rarity: "legendary", duplicate: true, xp_gained: 150 }] });
    const s = JSON.parse(after);
    expect(s).toMatchObject({ claimed: true, xp: 155, gift_rows: 0, gifts: 1, chests_available: 2, rank_points: 40 });
    expect(copies).toBe("1");
  });

  it("players cannot call it themselves", () => {
    expect(() =>
      run(`set local role authenticated; select set_config('request.jwt.claims', '{"sub":"${UID}"}', true);` + grant("cs_c")),
    ).toThrow();
  });
});
