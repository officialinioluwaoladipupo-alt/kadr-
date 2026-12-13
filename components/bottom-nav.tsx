"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Bookmark, Compass, Plus, Search, User } from "lucide-react";

const items = [
  { href: "/", label: "Feed", icon: Compass },
  { href: "/directory", label: "Directory", icon: Search },
  { href: "/new", label: "New", icon: Plus },
  { href: "/saved", label: "Saved", icon: Bookmark },
];

export function BottomNav({ handle }: { handle?: string }) {
  const pathname = usePathname();
  const profileHref = handle ? `/u/${handle}` : "/welcome";

  const links = [...items, { href: profileHref, label: "You", icon: User }];

  return (
    <nav className="k-nav z-40" aria-label="Main">
      {links.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={label}
            href={href}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={`k-nav__item relative ${active ? "k-nav__item--active" : ""}`}
          >
            {active && (
              <motion.span
                layoutId="nav-pill"
                className="absolute inset-0 rounded-pill bg-kadr-lime/25"
                transition={{ type: "spring", stiffness: 400, damping: 34 }}
              />
            )}
            <motion.span
              whileTap={{ scale: 0.85 }}
              className="relative inline-flex items-center justify-center"
            >
              <Icon size={18} strokeWidth={1.6} />
            </motion.span>
            {active && <span className="relative text-[12px]">{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
