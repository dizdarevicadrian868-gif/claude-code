"use client";
import { useActionState } from "react";
import { saveCosmetics } from "@/app/(tabs)/premium/actions";
import { FRAMES, THEMES } from "@/lib/premium/cosmetics";

export function Cosmetics({ frame, theme }: { frame: string | null; theme: string | null }) {
  const [state, action, pending] = useActionState(saveCosmetics, {});
  return (
    <form action={action} className="glass space-y-5 rounded-2xl p-5">
      <fieldset>
        <legend className="eyebrow mb-3">Profile frame</legend>
        <div className="flex flex-wrap gap-3">
          {[["", "None", "transparent"] as const, ...FRAMES.map((f) => [f.id, f.label, f.color] as const)].map(([id, label, color]) => (
            <label key={id || "none"} className="flex cursor-pointer flex-col items-center gap-1.5 text-[11px] text-mist">
              <input type="radio" name="frame" value={id} defaultChecked={(frame ?? "") === id} className="peer sr-only" />
              <span
                className="grid h-11 w-11 place-items-center rounded-full border border-white/10 peer-checked:outline peer-checked:outline-2 peer-checked:outline-offset-2 peer-checked:outline-gold"
                style={{ boxShadow: id ? `0 0 0 3px ${color} inset` : undefined }}
                aria-hidden
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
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
        {pending ? "Saving…" : "Save look"}
      </button>
    </form>
  );
}
