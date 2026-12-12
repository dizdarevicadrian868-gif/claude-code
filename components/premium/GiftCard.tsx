import { Bottle } from "@/components/bottle/Bottle";
import { Crown } from "@/components/ui/Wordmark";
import { noirBottle } from "@/lib/bottles/archetypes";

/** The app's own Noir Gold bottle with a warm gold glow (never a real bottle photo). */
const GIFT_BOTTLE = noirBottle("premium-welcome-gift", ["vanilla", "amber"]);

/** "Welcome gift: 1 guaranteed Legendary" — on the Premium page and in the Premium popup. */
export function GiftCard({ compact = false }: { compact?: boolean }) {
  const size = compact ? 46 : 56;
  return (
    <div className="relative flex items-center gap-4 overflow-hidden rounded-2xl border border-[#C9A96E]/45 bg-[radial-gradient(120%_140%_at_0%_50%,rgba(232,201,138,0.14),transparent_60%)] px-4 py-3">
      <div className="relative grid shrink-0 place-items-center" style={{ width: size + 18, height: size * 1.2 + 6 }} aria-hidden>
        <span className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,rgba(232,201,138,0.45),rgba(201,169,110,0.12)_60%,transparent)]" />
        <span className="absolute -top-0.5 left-1/2 z-10 -translate-x-1/2 text-[#E8C98A]">
          <Crown size={compact ? 12 : 14} />
        </span>
        <span className="relative mt-2">
          <Bottle spec={GIFT_BOTTLE} tags={["vanilla", "amber"]} size={size} label="" />
        </span>
      </div>
      <div className="min-w-0">
        <p className={`display italic leading-tight text-ivory ${compact ? "text-[1.3rem]" : "text-[1.5rem]"}`}>
          Welcome gift: <span className="text-[#E8C98A]">1 guaranteed Legendary</span>
        </p>
        <p className="mt-1 text-xs leading-relaxed text-mist">Yours the moment you join. Keep it forever.</p>
      </div>
    </div>
  );
}

/** Under the gold button wherever the gift is offered. */
export const GIFT_FINE_PRINT = "One gift per account. Premium never changes drop odds, rank or battle results.";
