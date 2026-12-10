/**
 * Kadr Tailwind theme.
 * Merge into tailwind.config.ts under `theme.extend`.
 * Pairs with design-system/tokens.css.
 */
import type { Config } from "tailwindcss";

export const kadrTheme: Config["theme"] = {
  extend: {
    colors: {
      bg: "#050505",
      surface: "#0D0D0D",
      surface2: "#161616",
      line: "rgba(255,255,255,0.10)",
      glass: "rgba(255,255,255,0.07)",
      ink: "#FFFFFF",
      muted: "#B4B4B4",
      faint: "#71717A",
      accent: "#FF7DBD",
      accent2: "#B8C270",
      glow: {
        green: "#4C5B3A",
        blue: "#6E8AA8",
        red: "#B33A22",
        teal: "#1E3C3E",
      },
    },
    fontFamily: {
      sans: ["Onest", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
    },
    fontSize: {
      display: ["72px", { lineHeight: "76px", letterSpacing: "-0.02em", fontWeight: "400" }],
      h1: ["40px", { lineHeight: "44px", letterSpacing: "-0.02em", fontWeight: "400" }],
      h2: ["28px", { lineHeight: "34px", letterSpacing: "-0.01em", fontWeight: "500" }],
      h3: ["20px", { lineHeight: "26px", fontWeight: "500" }],
      body: ["15px", { lineHeight: "24px" }],
      bodySm: ["13px", { lineHeight: "20px" }],
      label: ["11px", { lineHeight: "14px", letterSpacing: "0.06em", fontWeight: "500" }],
    },
    borderRadius: {
      chip: "12px",
      media: "20px",
      sheet: "24px",
      card: "32px",
      pill: "999px",
    },
    spacing: {
      1: "4px",
      2: "8px",
      3: "12px",
      4: "16px",
      6: "24px",
      8: "32px",
      12: "48px",
      16: "64px",
      24: "96px",
    },
    maxWidth: {
      content: "1120px",
    },
    backdropBlur: {
      glass: "20px",
    },
    transitionTimingFunction: {
      kadr: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    },
    boxShadow: {
      none: "none",
    },
  },
};

export default kadrTheme;
