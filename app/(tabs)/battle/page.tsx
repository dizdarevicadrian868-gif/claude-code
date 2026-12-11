import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Battle" };

export default function BattlePage() {
  return (
    <PageHeader eyebrow="The Arena" title={<>Two scents. <span className="italic text-gold-grad">One crown.</span></>}>
      Pick the perfume you think the crowd prefers. Agree with the majority to win rank points and chests.
    </PageHeader>
  );
}
