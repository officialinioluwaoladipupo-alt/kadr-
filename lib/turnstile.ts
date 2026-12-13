/**
 * Cloudflare Turnstile. The bot gate on Welcome and on the invite step.
 * Server only. The check is off when TURNSTILE_SECRET_KEY is empty, so
 * local work runs without a widget.
 */

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function turnstileRequired(): boolean {
  return Boolean(
    process.env.TURNSTILE_SECRET_KEY &&
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  );
}

function isPreviewHost(host?: string | null): boolean {
  if (!host) return false;
  const clean = host.split(":")[0].toLowerCase();
  return (
    clean === "localhost" ||
    clean === "127.0.0.1" ||
    clean.endsWith(".run.app") ||
    clean.endsWith(".agent37.app") ||
    clean.endsWith(".freebuff.site")
  );
}

/** True when the token is good, or when Turnstile is not active for this host. */
export async function verifyTurnstile(
  token: FormDataEntryValue | null | undefined,
  ip?: string | null,
  host?: string | null,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!secret || !siteKey) return true;
  if (isPreviewHost(host)) return true;
  if (typeof token !== "string" || !token) return false;

  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);

  try {
    const response = await fetch(SITEVERIFY, {
      method: "POST",
      body,
      cache: "no-store",
    });
    if (!response.ok) return false;
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}
