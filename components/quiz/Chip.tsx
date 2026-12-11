import Link from "next/link";

/** Filter chip that is a link: state lives in the URL, results are rendered on the server. */
export function ChipLink({ href, on, children }: { href: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      replace
      aria-current={on ? "true" : undefined}
      className={`rounded-full border px-3 py-2 text-center text-xs transition-colors ${on ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-mist"}`}
    >
      {children}
    </Link>
  );
}
