import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Quiz" };

export default function QuizPage() {
  return (
    <PageHeader eyebrow="Scent DNA" title={<>Discover your <span className="italic text-gold-grad">signature</span></>}>
      Ten quick questions reveal the scent families you love, and the perfumes that match.
    </PageHeader>
  );
}
