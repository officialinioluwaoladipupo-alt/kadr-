import { initials } from "@/lib/format";
import type { Profile } from "@/lib/data/types";

const HUES = [12, 38, 74, 104, 140, 172, 198, 228, 268, 300, 330];

function hue(handle: string) {
  let sum = 0;
  for (const char of handle) sum += char.charCodeAt(0);
  return HUES[sum % HUES.length];
}

export function Avatar({
  profile,
  size = 36,
  className = "",
}: {
  profile: Pick<Profile, "handle" | "name">;
  size?: number;
  className?: string;
}) {
  const h = hue(profile.handle);
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-white/10 font-medium tracking-tight text-white/90 ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, size * 0.34),
        background: `linear-gradient(145deg, hsl(${h} 26% 38%), hsl(${h} 18% 16%))`,
      }}
    >
      {initials(profile.name)}
    </span>
  );
}
