"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const ITEMS = [
  { href: "/quiz", label: "Scent DNA" },
  { href: "/quiz/dupes", label: "Dupes" },
  { href: "/quiz/occasion", label: "Occasion" },
  { href: "/quiz/gift", label: "Gift" },
];

export function QuizNav() {
  const path = usePathname();
  return (
    <nav aria-label="Discover" className="glass sticky top-3 z-40 mt-2 grid grid-cols-4 rounded-full p-1">
      {ITEMS.map((it) => {
        const active = path === it.href;
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`relative rounded-full py-2 text-center text-[11px] tracking-wide transition-colors ${active ? "text-ink" : "text-mist"}`}
          >
            {active && (
              <motion.span layoutId="quiz-pill" className="absolute inset-0 rounded-full bg-gold" transition={{ type: "spring", stiffness: 500, damping: 40 }} />
            )}
            <span className="relative">{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
