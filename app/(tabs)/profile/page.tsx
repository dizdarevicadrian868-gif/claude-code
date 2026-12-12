import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { SignInForm } from "@/components/profile/SignInForm";
import { UsernameForm } from "@/components/profile/UsernameForm";
import { ProfileView } from "@/components/profile/ProfileView";
import { Settings } from "@/components/profile/Settings";
import { getSessionUser } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";
import type { Profile } from "@/lib/game/types";
import { chestPoolSize, getCollection } from "@/lib/game/collection";
import { getSubscription } from "@/lib/premium/status";
import { getDetailedStats } from "@/lib/premium/stats";
import { premiumOffer } from "@/lib/premium/gift";
import { crownVoterWeeks } from "@/lib/cup/server";
import { getShopSnapshot } from "@/lib/shop/server";

export const metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { db, user } = await getSessionUser();

  if (!db || !user) {
    return (
      <>
        <PageHeader eyebrow="Your house" title={<>Your <span className="italic text-gold-grad">collection</span></>}>
          Sign in with your email to save your rank, chests and collection.
        </PageHeader>
        {error === "link" && <p role="alert" className="mb-4 text-sm text-[#e08a7a]">That link expired. Request a new one.</p>}
        <SignInForm enabled={supabaseConfigured} />
        <Link href="/premium" className="mt-8 block text-center text-[11px] uppercase tracking-[0.2em] text-gold">
          About Premium →
        </Link>
      </>
    );
  }

  const { data: profile } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>();
  if (!profile) {
    return (
      <>
        <PageHeader eyebrow="Welcome" title={<>One last <span className="italic text-gold-grad">touch</span></>} />
        <UsernameForm />
      </>
    );
  }

  const [{ premium }, shop] = await Promise.all([getSubscription(db, user.id), getShopSnapshot(db, user.id)]);
  return (
    <div className="space-y-12">
      {(profile.chests_available ?? 0) > 0 && (
        <Link href="/chests" className="glass flex items-center justify-between rounded-2xl px-5 py-4">
          <span className="text-sm">
            You have <span className="text-gold">{profile.chests_available}</span> chest{profile.chests_available === 1 ? "" : "s"} to open
          </span>
          <span className="text-gold" aria-hidden>→</span>
        </Link>
      )}
      <ProfileView
        profile={profile}
        own
        collection={await getCollection(db, user.id)}
        poolSize={await chestPoolSize()}
        premium={premium}
        offer={premium ? null : await premiumOffer(db, user.id)}
        crownVoter={await crownVoterWeeks(db, user.id)}
        stats={premium ? await getDetailedStats(db, user.id) : null}
        frame={shop.equipped.frame}
        gold={shop.gold}
      />
      <Settings profile={profile} />
    </div>
  );
}
