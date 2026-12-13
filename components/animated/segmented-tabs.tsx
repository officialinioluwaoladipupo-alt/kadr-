"use client";

import Link from "next/link";
import { motion } from "motion/react";

/** Sliding pill tabs. The pill moves with a spring between the items. */
export function SegmentedTabs({
  items,
  current,
  layoutKey = "tab",
}: {
  items: { key: string; label: string; href: string }[];
  current: string;
  layoutKey?: string;
}) {
  return (
    <div className="mt-4 flex gap-1 rounded-pill border border-white/10 bg-white/[0.04] p-1">
      {items.map((item) => {
        const active = current === item.key;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex-1 rounded-pill py-2 text-center text-[13px] transition-colors ${
              active ? "text-kadr-ink" : "text-kadr-muted hover:text-kadr-ink"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutKey}
                className="absolute inset-0 rounded-pill bg-white/10"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
