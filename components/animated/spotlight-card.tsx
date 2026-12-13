"use client";

import { useRef, type ReactNode } from "react";

/**
 * Card with a soft light that follows the pointer.
 * Inspired by the 21st.dev "spotlight card" pattern.
 */
export function SpotlightCard({
  children,
  className = "",
  color = "rgba(255,125,189,0.16)",
}: {
  children: ReactNode;
  className?: string;
  color?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={ref}
      onPointerMove={(event) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        el.style.setProperty("--my", `${event.clientY - rect.top}px`);
        el.style.setProperty("--spot", "1");
      }}
      onPointerLeave={() => {
        ref.current?.style.setProperty("--spot", "0");
      }}
      className={`group relative isolate overflow-hidden ${className}`}
      style={{ ["--spot-color" as string]: color }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          opacity: "var(--spot, 0)",
          background:
            "radial-gradient(220px circle at var(--mx, 50%) var(--my, 50%), var(--spot-color), transparent 70%)",
        }}
      />
      {children}
    </div>
  );
}
