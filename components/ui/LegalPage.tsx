import Link from "next/link";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-md px-5 py-10">
      <Link href="/" className="text-xs uppercase tracking-[0.2em] text-mist">← Back</Link>
      <h1 className="display mt-6 text-4xl">{title}</h1>
      <p className="mt-2 text-xs text-smoke">Last updated {updated}</p>
      <div className="hairline my-6" />
      <div className="space-y-4 text-sm leading-relaxed text-mist [&_h2]:display [&_h2]:pt-2 [&_h2]:text-xl [&_h2]:text-ivory">{children}</div>
    </main>
  );
}
