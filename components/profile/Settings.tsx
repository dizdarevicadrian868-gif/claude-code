"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { deleteAccount, signOut, updateSettings } from "@/app/(tabs)/profile/actions";
import type { Profile } from "@/lib/game/types";
import { PREMIUM_FAIR_PLAY } from "@/config/premium";

const input = "w-full border-b border-white/15 bg-transparent py-2 text-base outline-none focus:border-gold";

export function Settings({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(updateSettings, {});
  const [del, delAction, deleting] = useActionState(deleteAccount, {});
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="space-y-6">
      <div className="hairline" />
      <h2 className="display text-2xl">Settings</h2>

      <form action={action} className="glass space-y-5 rounded-2xl p-5">
        <label className="block">
          <span className="eyebrow">Username</span>
          <input name="username" defaultValue={profile.username} required pattern="[a-zA-Z0-9_.]{3,20}" className={`mt-1 ${input}`} />
        </label>
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-sm">Public profile</span>
            <span className="block text-xs text-mist">Others can find you in search and leaderboards.</span>
          </span>
          <input type="checkbox" name="is_public" defaultChecked={profile.is_public} className="h-5 w-5 accent-[#C9A96E]" />
        </label>
        {state.error && <p role="alert" className="text-sm text-[#e08a7a]">{state.error}</p>}
        {state.ok && <p role="status" className="text-sm text-gold">Saved.</p>}
        <button disabled={pending} className="w-full rounded-full border border-gold/50 py-2.5 text-sm text-gold disabled:opacity-40">
          {pending ? "Saving…" : "Save"}
        </button>
      </form>

      <Link href="/premium" className="glass flex items-center justify-between rounded-2xl px-5 py-4 text-sm">
        <span>
          Premium
          <span className="block text-xs text-mist">Members&apos; frame, themes, 9 showcase slots and stats. {PREMIUM_FAIR_PLAY}</span>
        </span>
        <span className="text-gold" aria-hidden>→</span>
      </Link>

      <form action={signOut}>
        <button className="w-full rounded-full border border-white/10 py-2.5 text-sm text-mist">Sign out</button>
      </form>

      <div className="rounded-2xl border border-[#e08a7a]/25 p-5">
        {!confirming ? (
          <button onClick={() => setConfirming(true)} className="text-sm text-[#e08a7a]">Delete my account</button>
        ) : (
          <form action={delAction} className="space-y-3">
            <p className="text-sm text-mist">This permanently deletes your profile, collection and history. Type DELETE to confirm.</p>
            <input name="confirm" autoComplete="off" aria-label="Type DELETE" className={input} />
            {del.error && <p role="alert" className="text-sm text-[#e08a7a]">{del.error}</p>}
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirming(false)} className="flex-1 rounded-full border border-white/10 py-2.5 text-sm">Cancel</button>
              <button disabled={deleting} className="flex-1 rounded-full bg-[#b5483a] py-2.5 text-sm text-ivory disabled:opacity-40">Delete forever</button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
