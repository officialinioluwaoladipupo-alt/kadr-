"use client";

import { useTransition } from "react";
import { toggleBlock } from "@/lib/data/actions";

export function UnblockButton({ handle }: { handle: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => void toggleBlock(handle))}
      className="k-btn k-btn--ghost h-8 !px-3 text-[12px]"
    >
      Unblock
    </button>
  );
}
