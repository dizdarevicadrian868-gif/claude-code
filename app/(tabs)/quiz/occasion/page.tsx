import { OccasionMode } from "@/components/quiz/OccasionMode";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { slim } from "@/lib/perfumes/slim";

export const metadata = { title: "Occasion mode" };
export const revalidate = 3600;

export default async function Page() {
  const perfumes = await getPerfumes();
  return <OccasionMode perfumes={perfumes.map(slim)} />;
}
