"use client";
import { useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase/browser";

export function SignInForm({ enabled }: { enabled: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setState(error ? "error" : "sent");
  }

  if (state === "sent") {
    return (
      <div className="glass rounded-3xl p-6 text-center" role="status">
        <p className="display text-2xl">Check your inbox</p>
        <p className="mt-2 text-sm text-mist">We sent a sign-in link to {email}. Open it on this device.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="glass space-y-4 rounded-3xl p-6">
      <label className="block">
        <span className="eyebrow">Email</span>
        <input
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={!enabled}
          placeholder="you@example.com"
          className="mt-2 w-full border-b border-white/15 bg-transparent py-2 text-base text-ivory outline-none placeholder:text-smoke focus:border-gold"
        />
      </label>
      <button
        type="submit"
        disabled={!enabled || state === "sending"}
        className="w-full rounded-full bg-gold py-3 text-sm font-medium tracking-wide text-ink transition-opacity disabled:opacity-40"
      >
        {state === "sending" ? "Sending…" : "Send sign-in link"}
      </button>
      {state === "error" && <p className="text-sm text-[#e08a7a]" role="alert">Could not send the link. Try again.</p>}
      {!enabled && (
        <p className="text-xs text-mist">Demo mode: sign-in is turned on once Supabase keys are added.</p>
      )}
      <p className="text-[11px] leading-relaxed text-smoke">
        We only store your email to sign you in. By continuing you accept the{" "}
        <Link href="/terms" className="underline decoration-gold/50">Terms</Link> and{" "}
        <Link href="/privacy" className="underline decoration-gold/50">Privacy policy</Link>.
      </p>
    </form>
  );
}
