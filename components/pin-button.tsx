"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Pin, PinOff } from "lucide-react";
import { togglePin } from "@/lib/data/actions";

export function PinButton({ id, pinned }: { id: string; pinned: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={(event) => {
        event.preventDefault();
        start(() => {
          void togglePin(id, !pinned).then(() => router.refresh());
        });
      }}
      className="inline-flex items-center gap-1 text-[11px] text-kadr-faint hover:text-kadr-ink"
    >
      {pinned ? <PinOff size={12} /> : <Pin size={12} />}
      {pinned ? "Unpin" : "Pin"}
    </button>
  );
}
