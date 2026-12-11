import { LegalPage } from "@/components/ui/LegalPage";

export const metadata = { title: "Privacy" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="December 2026">
      <h2>What we collect</h2>
      <p>Your email address, used only to sign you in. Your nickname and game data: votes, wins, rank, chests, collection and quiz results. If you subscribe to Premium, Stripe handles payment and we store only your subscription status, a Stripe customer ID and your confirmation that you are 18+ or have a parentwe store only your subscription status and a Stripe customer ID.apos;s or guardian&apos;s permission. Deleting your account cancels the subscription.</p>
      <h2>What we don&apos;t do</h2>
      <p>No ads, no tracking for advertising, no selling of data, no photo uploads, and we never show your email to other users.</p>
      <h2>Public profiles</h2>
      <p>If your profile is public, others can see your nickname, rank, stats and collection. You can make it private at any time.</p>
      <h2>Where data is stored</h2>
      <p>Data is stored with Supabase (database and sign-in) and Stripe (payments). The app is hosted on Vercel.</p>
      <h2>Deleting your data</h2>
      <p>Use &ldquo;Delete my account&rdquo; on your profile. This permanently removes your account and all game data.</p>
    </LegalPage>
  );
}
