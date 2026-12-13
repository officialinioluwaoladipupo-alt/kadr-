"use client";

import { X } from "lucide-react";
import { signInWithGoogle } from "@/lib/data/actions";
import { Turnstile } from "./turnstile";

/** A small sheet over the page for guest actions. The page stays behind it. */
export function SignInSheet({
  open,
  title,
  next,
  onClose,
}: {
  open: boolean;
  title: string;
  next: string;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="k-rise w-full max-w-[420px] rounded-sheet border border-white/10 bg-kadr-surface p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-h3">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="k-btn k-btn--ghost h-8 w-8 !px-0"
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        </div>
        <p className="mt-2 text-[13px] text-kadr-muted">
          Use your Google account. You come back to this page.
        </p>
        <form action={signInWithGoogle} className="mt-4">
          <input type="hidden" name="next" value={next} />
          <Turnstile />
          <button type="submit" className="k-btn k-btn--primary h-11 w-full text-[14px]">
            Continue with Google
          </button>
        </form>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 h-10 w-full text-[13px] text-kadr-muted hover:text-kadr-ink"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
