"use client";
import { useActionState, useState } from "react";
import { startCheckout } from "@/app/(tabs)/premium/actions";
import type { PriceLabels } from "@/lib/premium/prices";

export function CheckoutForm({
  prices,
  enabled,
  giftAvailable,
  finePrint,
}: {
  prices: PriceLabels;
  enabled: boolean;
  giftAvailable: boolean;
  finePrint: string;
}) {
  const [state, action, pending] = useActionState(startCheckout, {});
  const [plan, setPlan] = useState<"monthly" | "yearly">("yearly");
  const [consent, setConsent] = useState<"" | "adult" | "parental">("");

  return (
    <form action={action} className="space-y-6">
      <fieldset>
        <legend className="eyebrow mb-3">Choose a plan</legend>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ["monthly", prices.monthly, "per month"],
              ["yearly", prices.yearly, "per year"],
            ] as const
          ).map(([id, price, per]) => (
            <label
              key={id}
              className={`glass relative cursor-pointer rounded-2xl p-4 text-center transition-colors ${plan === id ? "border-gold/70" : ""}`}
            >
              <input type="radio" name="plan" value={id} checked={plan === id} onChange={() => setPlan(id)} className="sr-only" />
              <span className="block text-[10px] uppercase tracking-[0.2em] text-mist">{id === "monthly" ? "Monthly" : "Yearly"}</span>
              <span className="display mt-1 block text-3xl">{price}</span>
              <span className="block text-[11px] text-smoke">{per}</span>
              {id === "yearly" && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-2 py-0.5 text-[9px] uppercase tracking-[0.16em] text-ink">
                  Best value
                </span>
              )}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="glass space-y-3 rounded-2xl p-4">
        <legend className="sr-only">Age confirmation</legend>
        <p className="text-[11px] uppercase tracking-[0.2em] text-gold">Before you continue</p>
        {(
          [
            ["adult", "I am 18 or older."],
            ["parental", "I am under 18 and a parent or guardian has given me permission to subscribe."],
          ] as const
        ).map(([id, text]) => (
          <label key={id} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
            <input
              type="radio"
              name="consent"
              value={id}
              checked={consent === id}
              onChange={() => setConsent(id)}
              className="mt-1 h-4 w-4 accent-[#C9A96E]"
            />
            <span>{text}</span>
          </label>
        ))}
      </fieldset>

      {state.error && (
        <p role="alert" className="text-sm text-[#e08a7a]">
          {state.error}
        </p>
      )}

      <button
        disabled={!enabled || !consent || pending}
        className="w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink disabled:opacity-40"
      >
        {pending ? "Opening secure checkout…" : giftAvailable ? "Go Premium + get your Legendary" : "Continue to secure checkout"}
      </button>
      <p className="-mt-3 text-center text-[11px] leading-relaxed text-smoke">{finePrint}</p>
      <p className="text-center text-[11px] leading-relaxed text-smoke">
        Payment is handled by Stripe. Cancel anytime from this page. Renews automatically until cancelled.
      </p>
    </form>
  );
}
