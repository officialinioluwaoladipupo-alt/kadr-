import type { CSSProperties, ReactNode } from "react";

/**
 * Fade and rise when the block first shows. This is CSS only, so the page
 * does not ship an animation library to do it.
 */
export function Reveal({
  children,
  delay = 0,
  y = 20,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
}) {
  return (
    <div
      className={`k-reveal ${className}`}
      style={
        {
          animationDelay: `${delay}s`,
          "--reveal-y": `${y}px`,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}
