/**
 * Sets up Stripe for Scent Crown Premium. Safe to run again: it reuses what already exists.
 *
 *   npm run stripe:setup                                  (test mode, local)
 *   npm run stripe:setup -- --url https://your-app.vercel.app   (also creates the webhook)
 *
 * What it does, in the Stripe account that STRIPE_SECRET_KEY (.env.local) belongs to:
 *   1. Finds or creates the product "Scent Crown Premium" (tax code for digital services).
 *   2. Finds or creates the monthly and yearly prices from config/premium.ts
 *      (PREMIUM_PRICE_MONTHLY / PREMIUM_PRICE_YEARLY). Stripe prices can't be changed, so a new
 *      amount gets a new price; old prices are never deleted or archived, and existing
 *      subscribers stay on the price they have.
 *   3. Finds or creates a customer-portal setup (cancel, switch monthly/yearly, update card).
 *   4. With --url: finds or creates the webhook endpoint <url>/api/stripe/webhook.
 *
 * It writes the ids to .env.local (STRIPE_PRICE_MONTHLY, STRIPE_PRICE_YEARLY,
 * STRIPE_PORTAL_CONFIGURATION). A new webhook's signing secret goes to .env.production.local,
 * never to the screen. Live mode is refused unless you pass --live.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import Stripe from "stripe";
import { PREMIUM_CURRENCY, PREMIUM_PRICE_MONTHLY, PREMIUM_PRICE_YEARLY, premiumCents } from "../config/premium";
import { HANDLED } from "../lib/premium/webhook";

const APP = "scent-crown";
const PRODUCT_NAME = "Scent Crown Premium";
/** Stripe tax code "General – Electronically Supplied Services". Needed when Stripe handles tax (Managed Payments). */
const TAX_CODE = "txcd_10000000";
const args = process.argv.slice(2);
const flag = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? (args[i + 1] ?? "") : null;
};
const allowLive = args.includes("--live");
const siteUrl = flag("--url")?.replace(/\/$/, "") || null;

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("STRIPE_SECRET_KEY is missing. Put your Stripe secret key (sk_test_…) in .env.local, then run this again.");
  process.exit(1);
}
// The fetch client follows HTTPS_PROXY when Node runs with NODE_USE_ENV_PROXY=1 (behind a proxy).
const stripe = new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });

function setEnv(file: string, values: Record<string, string>) {
  let text = existsSync(file) ? readFileSync(file, "utf8") : "";
  for (const [k, v] of Object.entries(values)) {
    const line = `${k}=${v}`;
    const re = new RegExp(`^${k}=.*$`, "m");
    text = re.test(text) ? text.replace(re, line) : `${text}${text && !text.endsWith("\n") ? "\n" : ""}${line}\n`;
  }
  writeFileSync(file, text, { mode: 0o600 });
}

async function product(): Promise<Stripe.Product> {
  for await (const p of stripe.products.list({ active: true, limit: 100 })) {
    if (p.metadata?.app === APP || p.name === PRODUCT_NAME) {
      if (p.livemode && !allowLive) throw new Error("This is a live-mode key. Run with --live only when you mean to set up real payments.");
      if (p.metadata?.app !== APP || !p.tax_code) return stripe.products.update(p.id, { metadata: { app: APP }, tax_code: TAX_CODE });
      return p;
    }
  }
  const p = await stripe.products.create({ name: PRODUCT_NAME, tax_code: TAX_CODE, metadata: { app: APP } });
  if (p.livemode && !allowLive) {
    await stripe.products.update(p.id, { active: false });
    throw new Error("This is a live-mode key. Run with --live only when you mean to set up real payments.");
  }
  return p;
}

async function price(productId: string, plan: "monthly" | "yearly"): Promise<Stripe.Price> {
  const amount = premiumCents(plan === "yearly" ? PREMIUM_PRICE_YEARLY : PREMIUM_PRICE_MONTHLY);
  const currency = PREMIUM_CURRENCY.toLowerCase();
  const interval = plan === "yearly" ? "year" : "month";
  const lookup = `${APP}_premium_${plan}_${currency}_${amount}`;
  const found = await stripe.prices.list({ lookup_keys: [lookup], active: true, limit: 1 });
  if (found.data[0]) return found.data[0];
  // A matching price made by hand in the dashboard is reused too.
  for await (const p of stripe.prices.list({ product: productId, active: true, limit: 100 })) {
    if (p.unit_amount === amount && p.currency === currency && p.recurring?.interval === interval && p.recurring.interval_count === 1) {
      return p.lookup_key ? p : stripe.prices.update(p.id, { lookup_key: lookup });
    }
  }
  return stripe.prices.create({
    product: productId,
    currency,
    unit_amount: amount,
    recurring: { interval },
    lookup_key: lookup,
    nickname: `Premium ${plan}`,
    metadata: { app: APP, plan },
  });
}

async function portal(productId: string, priceIds: string[]): Promise<Stripe.BillingPortal.Configuration> {
  const features: Stripe.BillingPortal.ConfigurationCreateParams.Features = {
    subscription_cancel: { enabled: true, mode: "at_period_end" },
    subscription_update: {
      enabled: true,
      default_allowed_updates: ["price"],
      proration_behavior: "create_prorations",
      products: [{ product: productId, prices: priceIds }],
    },
    payment_method_update: { enabled: true },
    invoice_history: { enabled: true },
  };
  for await (const c of stripe.billingPortal.configurations.list({ active: true, limit: 100 })) {
    if (c.metadata?.app === APP) return stripe.billingPortal.configurations.update(c.id, { features });
  }
  return stripe.billingPortal.configurations.create({
    business_profile: { headline: "Manage your Scent Crown Premium" },
    features,
    metadata: { app: APP },
  });
}

async function webhook(url: string): Promise<{ endpoint: Stripe.WebhookEndpoint; created: boolean }> {
  const events = [...HANDLED] as Stripe.WebhookEndpointCreateParams.EnabledEvent[];
  for await (const w of stripe.webhookEndpoints.list({ limit: 100 })) {
    if (w.url === url) return { endpoint: await stripe.webhookEndpoints.update(w.id, { enabled_events: events, disabled: false }), created: false };
  }
  return { endpoint: await stripe.webhookEndpoints.create({ url, enabled_events: events, metadata: { app: APP } }), created: true };
}

try {
  const prod = await product();
  const [m, y] = [await price(prod.id, "monthly"), await price(prod.id, "yearly")];
  const conf = await portal(prod.id, [m.id, y.id]);
  setEnv(".env.local", { STRIPE_PRICE_MONTHLY: m.id, STRIPE_PRICE_YEARLY: y.id, STRIPE_PORTAL_CONFIGURATION: conf.id });

  const mode = prod.livemode ? "LIVE" : "test";
  console.log(`Stripe (${mode} mode) is set up:`);
  console.log(`  Product                       ${prod.id}`);
  console.log(`  STRIPE_PRICE_MONTHLY          ${m.id}  (${(m.unit_amount ?? 0) / 100} ${m.currency.toUpperCase()} / month)`);
  console.log(`  STRIPE_PRICE_YEARLY           ${y.id}  (${(y.unit_amount ?? 0) / 100} ${y.currency.toUpperCase()} / year)`);
  console.log(`  STRIPE_PORTAL_CONFIGURATION   ${conf.id}`);
  console.log("  Written to .env.local.");

  if (siteUrl) {
    const { endpoint, created } = await webhook(`${siteUrl}/api/stripe/webhook`);
    console.log(`  Webhook                       ${endpoint.url}`);
    if (created && endpoint.secret) {
      setEnv(".env.production.local", { STRIPE_WEBHOOK_SECRET: endpoint.secret });
      console.log("  Its signing secret (STRIPE_WEBHOOK_SECRET) was written to .env.production.local. It is not shown here.");
    } else {
      console.log("  It already existed. Its signing secret is under Developers → Webhooks → the endpoint → Reveal.");
    }
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}
