/**
 * Cloudflare Turnstile. The bot gate on Welcome and on the invite step.
 * Server only. The check is off when TURNSTILE_SECRET_KEY is empty, so
 * local work runs without a widget.
 */

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export function turnstileRequired(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY);
}

/** True when the token is good, or when no secret is set. */
export async function verifyTurnstile(
  token: FormDataEntryValue | null | undefined,
  ip?: string | null,
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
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
