export const SHORT_HOST = "kadr.co";

export const SITE_NAME = "Kadr";

export const TAGLINE = "Kadr: architecture process, shared.";

export const DESCRIPTION =
  "Post the process, not just the render. Share your Profile and get critique with a lens.";

/** A bare host like `kadr.com` breaks `new URL()`. Add the scheme when it is missing. */
function withScheme(value: string): string {
  const text = value.trim();
  return /^https?:\/\//i.test(text) ? text : `https://${text}`;
}

export const SITE_URL = withScheme(
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://getkadr.com",
);

export const SHORT_URL = withScheme(
  process.env.NEXT_PUBLIC_SHORT_URL ?? "https://kadr.co",
);

function trimSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

/** True only when a separate short domain is set, e.g. kadr.co. */
export function hasShortDomain(): boolean {
  try {
    return new URL(SHORT_URL).host !== new URL(SITE_URL).host;
  } catch {
    return false;
  }
}

/**
 * The link people share. It uses the short domain when one is set,
 * else /@handle on the current host. Both serve the Profile page.
 */
export function profileShareUrl(handle: string, origin?: string): string {
  const base = hasShortDomain() ? SHORT_URL : (origin ?? SITE_URL);
  return `${trimSlash(base)}/@${handle}`;
}

/** The share link without "https://", for display. */
export function profileShareLabel(handle: string, origin?: string): string {
  return profileShareUrl(handle, origin).replace(/^https?:\/\//, "");
}

export function profileCanonicalUrl(handle: string): string {
  return `${SITE_URL}/u/${handle}`;
}

export function projectCanonicalUrl(handle: string, slug: string): string {
  return `${SITE_URL}/p/${handle}/${slug}`;
}

/** Preview cards need a full http(s) URL. Data URLs stay out of the meta tags. */
export function previewImage(src?: string): string | undefined {
  return src && /^https?:\/\//.test(src) ? src : undefined;
}
