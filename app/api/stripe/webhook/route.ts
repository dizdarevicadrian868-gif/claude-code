import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { stripe } from "@/lib/premium/stripe";
import { giftTargetForEvent, rowForEvent } from "@/lib/premium/webhook";
import { grantPremiumGift } from "@/lib/premium/gift";
import { supabaseAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Stripe → subscriptions table. Signature-checked; the only writer of subscription status. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await req.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const row = rowForEvent(event, { monthly: process.env.STRIPE_PRICE_MONTHLY, yearly: process.env.STRIPE_PRICE_YEARLY });
  if (!row) return NextResponse.json({ received: true, ignored: event.type });

  const db = supabaseAdmin();
  let error;
  if (row.user_id) {
    ({ error } = await db.from("subscriptions").upsert(row, { onConflict: "user_id" }));
  } else if (row.stripe_customer_id) {
    // Subscription made outside our checkout: match it by customer.
    ({ error } = await db.from("subscriptions").update(row).eq("stripe_customer_id", row.stripe_customer_id));
  }
  if (error) return NextResponse.json({ error: "Could not save" }, { status: 500 });

  // Premium welcome gift: only for events that confirm a payment. Once per account, ever:
  // the database ignores repeats, renewals, plan changes and new subscriptions after cancelling.
  const target = giftTargetForEvent(event);
  if (target && (await grantPremiumGift(db, target)) === "error") {
    // Stripe retries the event, which is safe because granting is idempotent.
    return NextResponse.json({ error: "Could not grant the welcome gift" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
