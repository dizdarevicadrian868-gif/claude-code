import { LegalPage } from "@/components/ui/LegalPage";

export const metadata = { title: "Terms" };

export default function Terms() {
  return (
    <LegalPage title="Terms of use" updated="December 2026">
      <p>Scent Crown is a game for discovering perfumes. By using it you agree to these terms.</p>
      <h2>Your account</h2>
      <p>Use a nickname, not your real name. Don&apos;t impersonate others or use offensive names. You can delete your account at any time from your profile.</p>
      <h2>Chests and rewards</h2>
      <p>Chests are free and earned only by playing. They can never be bought with real money and have no cash value. Drop odds are shown on the chest screen.</p>
      <h2>Premium</h2>
      <p>Premium is an optional subscription for cosmetics and extra statistics. Premium never changes drop odds, rank or battle results, and chests are always free and earned. Premium members get one Legendary perfume as a one-time welcome gift. You can cancel at any time in the billing portal. If you are under 18 you need a parent&apos;s or guardian&apos;s permission to subscribe.</p>
      <h2>Perfume information</h2>
      <p>Prices are approximate and some are estimates. Dupe suggestions are opinions, not claims that products are identical. Brand and product names belong to their owners. Scent Crown is not affiliated with any perfume house.</p>
      <h2>Photos and credits</h2>
      <p>Some perfume photos are used under open licences. See <a href="/credits" className="underline decoration-gold/50">Credits</a> for sources.</p>
      <h2>Fair play</h2>
      <p>Don&apos;t use bots or multiple accounts to manipulate votes. We may remove votes or accounts that do.</p>
    </LegalPage>
  );
}
