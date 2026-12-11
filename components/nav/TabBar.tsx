"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const TABS = [
  {
    href: "/",
    label: "Home",
    icon: <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />,
  },
  {
    href: "/quiz",
    label: "Quiz",
    icon: (
      <>
        <circle cx="12" cy="12" r="7.5" />
        <path d="M9.8 10a2.3 2.3 0 1 1 3.2 2.1c-.6.3-1 .8-1 1.5v.4M12 16.8v.2" />
      </>
    ),
  },
  {
    href: "/battle",
    label: "Battle",
    icon: <path d="m5 19 9-9m-6-5 11 11M19 19l-3-3m-8 3 3-3M5 5l2 2m10-2-3 3" />,
  },
  {
    href: "/top",
    label: "Top",
    icon: (
      <>
        <path d="M4 17.5 5 8l4 3.5L12 5l3 6.5L19 8l1 9.5z" />
        <path d="M4.5 20h15" />
      </>
    ),
  },
  {
    href: "/profile",
    label: "Profile",
    icon: (
      <>
        <circle cx="12" cy="9" r="3.5" />
        <path d="M5.5 19.5c1.2-3 3.7-4.5 6.5-4.5s5.3 1.5 6.5 4.5" />
      </>
    ),
  },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom)]"
      style={{
        background: "linear-gradient(180deg, rgba(11,11,14,0) 0%, rgba(11,11,14,0.92) 30%, #0B0B0E 100%)",
      }}
    >
      <div className="mx-auto max-w-md px-4">
        <div className="hairline" />
        <ul className="grid h-[var(--tabbar-h)] grid-cols-5">
          {TABS.map((t) => {
            const active = isActive(pathname, t.href);
            return (
              <li key={t.href} className="relative">
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className="flex h-full flex-col items-center justify-center gap-1"
                >
                  {active && (
                    <motion.span
                      layoutId="tab-indicator"
                      className="absolute top-0 h-px w-10 bg-gold"
                      style={{ boxShadow: "0 0 12px 1px rgba(201,169,110,0.7)" }}
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                  <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                    className={`transition-colors duration-300 ${active ? "text-gold" : "text-smoke"}`}
                  >
                    {t.icon}
                  </svg>
                  <span
                    className={`text-[10px] tracking-[0.14em] uppercase transition-colors duration-300 ${
                      active ? "text-ivory" : "text-smoke"
                    }`}
                  >
                    {t.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
