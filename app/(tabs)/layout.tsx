import { TabBar } from "@/components/nav/TabBar";

export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto min-h-dvh max-w-md px-5 pt-[max(env(safe-area-inset-top),1.25rem)] pb-[calc(var(--tabbar-h)+env(safe-area-inset-bottom)+2rem)]">
        {children}
      </main>
      <TabBar />
    </>
  );
}
