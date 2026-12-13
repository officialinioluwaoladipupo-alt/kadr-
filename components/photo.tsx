/* eslint-disable @next/next/no-img-element */
import type { CSSProperties } from "react";

/**
 * A photo. Seed photos have small WebP copies next to the JPEG, so a phone
 * downloads the size it needs. Other sources load as before.
 */
const SEED = /^\/seed\/([a-z0-9-]+)\.jpe?g$/i;

export function Photo({
  src,
  alt,
  className = "",
  sizes = "100vw",
  priority = false,
  style,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  style?: CSSProperties;
}) {
  const common = {
    className,
    style,
    loading: priority ? ("eager" as const) : ("lazy" as const),
    decoding: "async" as const,
    fetchPriority: priority ? ("high" as const) : undefined,
  };

  const match = SEED.exec(src);
  if (!match) return <img src={src} alt={alt} {...common} />;

  const base = `/seed/${match[1]}`;
  return (
    <img
      src={`${base}-720.webp`}
      alt={alt}
      srcSet={`${base}-360.webp 360w, ${base}-720.webp 720w`}
      sizes={sizes}
      {...common}
    />
  );
}
