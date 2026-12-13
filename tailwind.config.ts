import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // shadcn/ui semantic colours
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",

        // Kadr palette, see design-system/
        kadr: {
          bg: "#050505",
          surface: "#0D0D0D",
          surface2: "#161616",
          line: "rgba(255,255,255,0.10)",
          glass: "rgba(255,255,255,0.07)",
          ink: "#FFFFFF",
          muted: "#B4B4B4",
          faint: "#71717A",
          pink: "#FF7DBD",
          lime: "#B8C270",
        },
      },
      fontFamily: {
        sans: ["var(--font-onest)", "system-ui", "-apple-system", "sans-serif"],
      },
      fontSize: {
        display: [
          "clamp(44px, 12vw, 72px)",
          { lineHeight: "1.05", letterSpacing: "-0.02em", fontWeight: "400" },
        ],
        h1: ["40px", { lineHeight: "1.1", letterSpacing: "-0.02em", fontWeight: "400" }],
        h2: ["28px", { lineHeight: "1.2", letterSpacing: "-0.01em", fontWeight: "500" }],
        h3: ["20px", { lineHeight: "1.3", fontWeight: "500" }],
        body: ["15px", { lineHeight: "1.6" }],
        bodySm: ["13px", { lineHeight: "1.55" }],
        label: ["11px", { lineHeight: "1.3", letterSpacing: "0.06em", fontWeight: "500" }],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        chip: "12px",
        media: "20px",
        sheet: "24px",
        card: "32px",
        pill: "999px",
      },
      // Spacing: Tailwind's 4px scale already matches the Kadr 4px grid.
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
  },
  plugins: [animate],
} satisfies Config;
