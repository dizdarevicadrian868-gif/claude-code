"use client";
import { useActionState } from "react";
import { createProfile } from "@/app/(tabs)/profile/actions";

export function UsernameForm() {
  const [state, action, pending] = useActionState(createProfile, {});
  return (
    <form action={action} className="glass space-y-4 rounded-3xl p-6">
      <p className="display text-2xl">Choose your name</p>
      <p className="text-sm text-mist">A nickname only. Please don&apos;t use your real name.</p>
      <input
        name="username"
        required
        minLength={3}
        maxLength={20}
        pattern="[a-zA-Z0-9_.]{3,20}"
        autoComplete="off"
        autoCapitalize="none"
        aria-label="Username"
        placeholder="e.g. velvet_nose"
        className="w-full border-b border-white/15 bg-transparent py-2 text-base outline-none placeholder:text-smoke focus:border-gold"
      />
      {state.error && <p className="text-sm text-[#e08a7a]" role="alert">{state.error}</p>}
      <button disabled={pending} className="w-full rounded-full bg-gold py-3 text-sm font-medium text-ink disabled:opacity-40">
        {pending ? "Saving…" : "Continue"}
      </button>
    </form>
  );
}
