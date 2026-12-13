import { SITE_URL, SHORT_URL } from "./site";

/**
 * The return address after Google sign-in. A request can send any Host value,
 * so we trust a short list of hosts and fall back to the real site.
 */

const HOST_RE = /^[a-z0-9.-]+(:\d{1,5})?$/i;

function knownHosts(): Set<string> {
  const list = new Set<string>(["localhost", "localhost:3000", "127.0.0.1:3000"]);
  for (const value of [SITE_URL, SHORT_URL]) {
    try {
      list.add(new URL(value).host.toLowerCase());
    } catch {
      /* a bad env value never becomes a trusted host */
    }
  }
  return list;
}

function trusted(host: string): boolean {
  if (knownHosts().has(host)) return true;
  // The shared preview hosts this project runs on.
  return (
    host.endsWith(".agent37.app") ||
    host.endsWith(".freebuff.site") ||
    host.endsWith(".run.app")
  );
}

export function siteOrigin(): string {
  try {
    return new URL(SITE_URL).origin;
  } catch {
    return "https://getkadr.com";
  }
}

/** A safe absolute origin for the current request. */
export function safeOrigin(headers: {
  get(name: string): string | null;
}): string {
  const raw = (headers.get("x-forwarded-host") ?? headers.get("host") ?? "")
    .trim()
    .toLowerCase();
  const proto = headers.get("x-forwarded-proto") === "https" ? "https" : "http";

  if (!HOST_RE.test(raw) || !trusted(raw)) return siteOrigin();
  return `${proto}://${raw}`;
}
