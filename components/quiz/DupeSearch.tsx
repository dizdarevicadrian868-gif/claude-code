"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

/** Search box that writes ?q= to the URL (debounced); results render on the server. */
export function DupeSearch({ initial }: { initial: string }) {
  const [q, setQ] = useState(initial);
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (q === initial) return;
    const t = setTimeout(() => router.replace(q ? `${path}?q=${encodeURIComponent(q)}` : path, { scroll: false }), 250);
    return () => clearTimeout(t);
  }, [q, initial, path, router]);
  return (
    <input
      type="search"
      value={q}
      onChange={(e) => setQ(e.target.value)}
      placeholder="Search a perfume or house"
      aria-label="Search a perfume"
      className="glass mt-6 w-full rounded-full px-5 py-3 text-base outline-none placeholder:text-smoke focus:border-gold/50"
    />
  );
}
