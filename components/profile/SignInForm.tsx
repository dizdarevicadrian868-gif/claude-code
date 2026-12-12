"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/browser";

const PENDING_KEY = "sc-signin-pending";

export function SignInForm({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "busy">("idle");
  const [detail, setDetail] = useState("");

  // Keep the "check your inbox" screen after a reload in this tab.
  useEffect(() => {
    const pending = sessionStorage.getItem(PENDING_KEY);
    if (pending) {
      setEmail(pending);
      setState("sent");
    }
  }, []);

  // While waiting: once the link is opened (often in another tab), this tab
  // sees the new session cookie and shows the signed-in profile.
  useEffect(() => {
    if (state !== "sent" || !enabled) return;
    const db = supabaseBrowser();
    let done = false;
    const check = async () => {
      if (done) return;
      const { data } = await db.auth.getSession();
      if (data.session && !done) {
        done = true;
        sessionStorage.removeItem(PENDING_KEY);
        router.refresh();
      }
    };
    const timer = setInterval(check, 3000);
    window.addEventListener("focus", check);
    return () => {
      done = true;
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [state, enabled, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setDetail(error.message);
      setState(error.status === 429 ? "busy" : "error");
      return;
    }
    sessionStorage.setItem(PENDING_KEY, email);
    setState("sent");
  }

  function startOver() {
    sessionStorage.removeItem(PENDING_KEY);
    setState("idle");
  }

  if (state === "sent") {
    return (
      <div className="glass space-y-4 rounded-3xl p-6 text-center" role="status">
        <p className="display text-2xl">Check your inbox</p>
        <p className="text-sm text-mist">
          We sent a sign-in link to <span className="text-ivory">{email}</span>. Open it on this device.
          This page updates by itself when you are signed in.
        </p>
        <p className="text-xs text-smoke">No email? Check spam, or wait a minute.</p>
        <button
          type="button"
          onClick={startOver}
          className="w-full rounded-full border border-gold/40 py-3 text-sm font-medium tracking-wide text-gold"
        >
          Send a new link
        </button>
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
      {state === "error" && (
        <p className="text-sm text-[#e08a7a]" role="alert">
          Could not send the link. Try again.
          {detail && <span className="mt-1 block text-xs text-smoke">{detail}</span>}
        </p>
      )}
      {state === "busy" && (
        <p className="text-sm text-[#e08a7a]" role="alert">Too many links sent. Wait a few minutes and try again.</p>
      )}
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
