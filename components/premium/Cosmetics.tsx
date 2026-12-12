"use client";
import { useActionState } from "react";
import { saveCosmetics } from "@/app/(tabs)/premium/actions";
import Link from "next/link";
import { THEMES } from "@/lib/premium/cosmetics";

export function Cosmetics({ theme }: { theme: string | null }) {
  const [state, action, pending] = useActionState(saveCosmetics, {});
  return (
    <form action={action} className="glass space-y-5 rounded-2xl p-5">
      <p className="text-xs text-mist">
        Profile frames live in the{" "}
        <Link href="/shop" className="text-gold underline-offset-4 hover:underline">Shop</Link>, bought with Gold you earn. As a member you can claim the
        members&apos; frame of the month there.
      </p>
      <fieldset>
        <legend className="eyebrow mb-3">Profile theme</legend>
        <div className="grid grid-cols-2 gap-2">
          {[["", "Classic", ""] as const, ...THEMES.map((t) => [t.id, t.label, t.gradient] as const)].map(([id, label, g]) => (
            <label key={id || "classic"} className="cursor-pointer">
              <input type="radio" name="theme" value={id} defaultChecked={(theme ?? "") === id} className="peer sr-only" />
              <span
                className="block rounded-xl border border-white/10 px-3 py-3 text-center text-xs peer-checked:border-gold/70"
                style={{ background: g || undefined }}
              >
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {state.error && <p role="alert" className="text-sm text-[#e08a7a]">{state.error}</p>}
      {state.ok && <p role="status" className="text-sm text-gold">Saved.</p>}
      <button disabled={pending} className="w-full rounded-full border border-gold/50 py-2.5 text-sm text-gold disabled:opacity-40">
        {pending ? "Saving…" : "Save theme"}
      </button>
    </form>
  );
}
