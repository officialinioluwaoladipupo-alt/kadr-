"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

const blobs = [
  {
    className:
      "-left-[30%] -top-[25%] h-[75vh] w-[85vw] bg-[radial-gradient(closest-side,rgba(76,91,58,0.85),transparent)]",
    drift: { x: [0, 46, -18, 0], y: [0, 26, -14, 0], scale: [1, 1.08, 0.97, 1] },
    duration: 22,
  },
  {
    className:
      "right-[-25%] top-[2%] h-[55vh] w-[70vw] bg-[radial-gradient(closest-side,rgba(110,138,168,0.55),transparent)]",
    drift: { x: [0, -34, 20, 0], y: [0, 30, 8, 0], scale: [1, 1.12, 1, 1] },
    duration: 28,
  },
  {
    className:
      "bottom-[-10%] left-[15%] h-[45vh] w-[70vw] bg-[radial-gradient(closest-side,rgba(255,125,189,0.28),transparent)]",
    drift: { x: [0, 24, -28, 0], y: [0, -18, 10, 0], scale: [1, 1.06, 1, 1] },
    duration: 34,
  },
];

/** Soft moving light behind the top of a page. */
export function Aurora({
  className = "",
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      {blobs.map((blob, index) =>
        reduce ? (
          <div
            key={index}
            className={`absolute rounded-full blur-[80px] ${blob.className}`}
          />
        ) : (
          <motion.div
            key={index}
            className={`absolute rounded-full blur-[80px] ${blob.className}`}
            animate={blob.drift}
            transition={{
              duration: blob.duration,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ),
      )}
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-b from-transparent to-kadr-bg" />
      {children}
    </div>
  );
}
