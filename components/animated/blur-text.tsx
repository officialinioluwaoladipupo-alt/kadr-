"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";

/**
 * Word or letter reveal with a blur. Adapted from ReactBits "Blur Text"
 * and set to the Kadr motion curve.
 */
export function BlurText({
  text,
  by = "word",
  stagger = 0.07,
  delay = 0,
  className = "",
  once = true,
}: {
  text: string;
  by?: "word" | "char";
  stagger?: number;
  delay?: number;
  className?: string;
  once?: boolean;
}) {
  const reduce = useReducedMotion();
  const parts = useMemo(
    () => (by === "char" ? Array.from(text) : text.split(" ")),
    [text, by],
  );

  if (reduce) return <span className={className}>{text}</span>;

  return (
    <motion.span
      className={className}
      aria-label={text}
      initial="hidden"
      whileInView="show"
      viewport={{ once, margin: "-60px" }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: stagger, delayChildren: delay } },
      }}
    >
      {parts.map((part, index) => (
        <motion.span
          key={`${part}-${index}`}
          aria-hidden
          className="inline-block will-change-transform"
          variants={{
            hidden: { opacity: 0, y: 16, filter: "blur(12px)" },
            show: {
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
              transition: { duration: 0.75, ease: [0.2, 0.8, 0.2, 1] },
            },
          }}
        >
          {part}
          {by === "word" && index < parts.length - 1 ? "\u00A0" : null}
        </motion.span>
      ))}
    </motion.span>
  );
}
