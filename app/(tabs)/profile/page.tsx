import { PageHeader } from "@/components/ui/PageHeader";

export const metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <PageHeader eyebrow="Your house" title={<>Your <span className="italic text-gold-grad">collection</span></>}>
      Sign in with your email to save your rank, chests and collection.
    </PageHeader>
  );
}
