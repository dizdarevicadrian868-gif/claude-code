import Link from "next/link";
import { ChestOpening } from "@/components/chest/ChestOpening";
import { ChestArt } from "@/components/chest/ChestArt";
import { RarityIcon, RARITY_META } from "@/components/ui/rarity";
import { getSessionUser } from "@/lib/supabase/server";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { BATTLE, CHEST_ODDS, DUPLICATE_XP, RARITIES } from "@/config/game";

export const metadata = { title: "Chests" };
export const dynamic = "force-dynamic";

export default async function ChestsPage() {
  const { db, user } = await getSessionUser();
  const profile =
    db && user
      ? (await db.from("profiles").select("chests_available").eq("id", user.id).maybeSingle<{ chests_available: number }>()).data
      : null;

  return (
    <div className="space-y-10">
      <header className="flex items-baseline justify-between pt-4">
        <h1 className="display text-3xl">
          Free <span className="italic text-gold-grad">chests</span>
        </h1>
        <span className="eyebrow">Earned, never bought</span>
      </header>

      {profile ? (
        <ChestOpening initialCount={profile.chests_available} />
      ) : (
        <div className="glass flex flex-col items-center rounded-3xl p-6 text-center">
          <ChestArt size={160} priority />
          <p className="mt-4 text-sm text-mist">
            {user ? "Pick a nickname first." : "Sign in, win battles and earn free chests."} Every {BATTLE.winsPerChest} wins earn one,
            up to {BATTLE.maxChestsPerDay} a day.
          </p>
          <Link
            href="/profile"
            className="mt-5 w-full rounded-full bg-gradient-to-r from-gold-deep via-gold to-gold-soft py-3.5 text-sm font-medium tracking-wide text-ink"
          >
            {user ? "Choose your nickname" : "Sign in"}
          </Link>
        </div>
      )}

      <Odds />
    </div>
  );
}

async function Odds() {
  const pool = (await getPerfumes()).filter((p) => p.chest_eligible);
  const sizes = Object.fromEntries(RARITIES.map((r) => [r, pool.filter((p) => p.rarity === r).length]));
  return (
    <section aria-labelledby="odds">
      <h2 id="odds" className="display mb-1 text-2xl">
        Drop odds
      </h2>
      <p className="mb-4 text-xs leading-relaxed text-mist">
        The same for everyone. Premium never changes them. Each chest holds one perfume; the perfume within a rarity is picked
        at random.
      </p>
      <table className="w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th>Rarity</th>
            <th>Chance</th>
            <th>Perfumes in pool</th>
            <th>Duplicate becomes</th>
          </tr>
        </thead>
        <tbody>
          {RARITIES.map((r) => (
            <tr key={r} className="border-b border-white/6 last:border-0">
              <td className="py-3">
                <span className="flex items-center gap-2" style={{ color: RARITY_META[r].color }}>
                  <RarityIcon rarity={r} size={13} /> {RARITY_META[r].label}
                </span>
              </td>
              <td className="display py-3 text-right text-xl">{CHEST_ODDS[r]}%</td>
              <td className="py-3 text-right text-[11px] text-mist">{sizes[r]} perfumes</td>
              <td className="py-3 text-right text-[11px] text-mist">dup. +{DUPLICATE_XP[r]} XP</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-[11px] leading-relaxed text-smoke">
        Only perfumes with a verified retail price can drop, because their price sets their rarity. Chests can&rsquo;t be bought
        with money, ever.
      </p>
    </section>
  );
}
