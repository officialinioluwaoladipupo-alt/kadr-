export type ContactKind = "whatsapp" | "email" | "link";

export interface Contact {
  kind: ContactKind;
  href: string;
  label: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** A phone number needs a country code, so a local "0803…" number is rejected. */
const PHONE_RE = /^\+[0-9][0-9\s\-()]{6,18}$/;

/**
 * Read one contact value: a phone number, an email or a link.
 * The WhatsApp and email cases return a working href.
 */
export function parseContact(raw?: string | null): Contact | null {
  const value = raw?.trim();
  if (!value) return null;

  if (/^mailto:/i.test(value) || EMAIL_RE.test(value)) {
    const email = value.replace(/^mailto:/i, "").trim();
    return { kind: "email", href: `mailto:${email}`, label: "Email" };
  }

  const waMatch = value.match(/^(?:https?:\/\/)?(?:www\.)?wa\.me\/([0-9]+)/i);
  const phone = waMatch ? `+${waMatch[1]}` : value;
  if (PHONE_RE.test(phone)) {
    const digits = phone.replace(/[^0-9]/g, "");
    return { kind: "whatsapp", href: `https://wa.me/${digits}`, label: "WhatsApp" };
  }

  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) return null;
    return {
      kind: "link",
      href: url.toString(),
      label: url.hostname.replace(/^www\./, ""),
    };
  } catch {
    return null;
  }
}
