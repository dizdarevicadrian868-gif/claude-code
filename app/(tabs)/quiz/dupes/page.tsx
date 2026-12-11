import { DupeFinder } from "@/components/quiz/DupeFinder";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { slim } from "@/lib/perfumes/slim";

export const metadata = { title: "Dupe finder" };
export const revalidate = 3600;

export default async function Page() {
  const perfumes = await getPerfumes();
  return <DupeFinder perfumes={perfumes.map(slim)} />;
}
