"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Fade and lift each page after a route change. CSS does the work, so no
 * animation library loads on the first visit.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="k-route">
      {children}
    </div>
  );
}
