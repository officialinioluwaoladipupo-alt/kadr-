"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

  return (
    <nav className="k-nav z-40" aria-label="Main">
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={`k-nav__item ${active ? "k-nav__item--active" : ""}`}
          >
            <Icon size={18} strokeWidth={1.6} />
            {active && <span className="text-[12px]">{label}</span>}
          </Link>
        );
      })}
      <Link
        href={profileHref}
        aria-label="Your Profile"
        aria-current={pathname.startsWith("/u/") ? "page" : undefined}
        className={`k-nav__item ${pathname.startsWith("/u/") ? "k-nav__item--active" : ""}`}
      >
        <User size={18} strokeWidth={1.6} />
        {pathname.startsWith("/u/") && <span className="text-[12px]">You</span>}
      </Link>
    </nav>
  );
}
