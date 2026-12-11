export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="pt-6 pb-8">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="display mt-3 text-[2.6rem]">{title}</h1>
      {children && <p className="mt-3 max-w-[30ch] text-sm leading-relaxed text-mist">{children}</p>}
      <div className="hairline mt-8" />
    </header>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-baseline justify-between">
      <h2 className="display text-2xl">{children}</h2>
      {action}
    </div>
  );
}
