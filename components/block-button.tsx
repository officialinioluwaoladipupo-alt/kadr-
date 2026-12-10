"use client";

import { useState, useTransition } from "react";
import { ShieldOff } from "lucide-react";
import { toggleBlock } from "@/lib/data/actions";

export function BlockButton({ handle }: { handle: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex items-center gap-1.5 text-[12px] text-kadr-faint hover:text-kadr-ink"
      >
        <ShieldOff size={13} strokeWidth={1.6} /> Block
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 text-[12px] text-kadr-muted">
      Blocking hides you from each other everywhere.
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(() => {
            void toggleBlock(handle).then(() => {
              window.location.href = "/";
            });
          })
        }
        className="rounded-pill border border-white/15 px-2.5 py-1 text-kadr-ink"
      >
        {pending ? "Blocking…" : "Confirm"}
      </button>
      <button
        type="button"
        onClick={() => setConfirming(false)}
        className="text-kadr-faint"
      >
        Cancel
      </button>
    </span>
  );
}
