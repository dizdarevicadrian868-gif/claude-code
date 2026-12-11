import { PageHeader } from "@/components/ui/PageHeader";
import { SignInForm } from "@/components/profile/SignInForm";
import { UsernameForm } from "@/components/profile/UsernameForm";
import { ProfileView } from "@/components/profile/ProfileView";
import { Settings } from "@/components/profile/Settings";
import { getSessionUser } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/supabase/config";
import type { Profile } from "@/lib/game/types";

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

  return (
    <div className="space-y-12">
      <ProfileView profile={profile} own />
      <Settings profile={profile} />
    </div>
  );
}
