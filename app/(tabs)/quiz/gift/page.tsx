import { GiftFinder } from "@/components/quiz/GiftFinder";
import { getPerfumes } from "@/lib/perfumes/catalog";
import { slim } from "@/lib/perfumes/slim";

export const metadata = { title: "Gift finder" };
export const revalidate = 3600;

export default async function Page() {
  const perfumes = await getPerfumes();
  return <GiftFinder perfumes={perfumes.map(slim)} />;
}
