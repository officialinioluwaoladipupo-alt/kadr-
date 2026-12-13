"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { profileShareUrl } from "@/lib/site";

export function ShareProfileButton({ handle }: { handle: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = profileShareUrl(handle, window.location.origin);
    try {
      if (navigator.share) {
        await navigator.share({ title: `@${handle} on Kadr`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* the user dismissed the share sheet */
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label="Share Profile"
      className="k-btn k-btn--ghost h-9 w-9 !px-0"
    >
      {copied ? <Check size={16} /> : <Share2 size={16} strokeWidth={1.6} />}
    </button>
  );
}
