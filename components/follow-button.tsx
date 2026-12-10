"use client";

import { useState, useTransition } from "react";
import { Check, Plus } from "lucide-react";
import { toggleFollow } from "@/lib/data/actions";

export function FollowButton({
  handle,
  initial,
  signedIn,
}: {
  handle: string;
  initial: boolean;
  signedIn: boolean;
}) {
  const [following, setFollowing] = useState(initial);
  const [pending, start] = useTransition();

  if (!signedIn) {
    return (
      <a href="/welcome" className="k-btn h-9 !px-4 text-[13px]">
        Follow
      </a>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={following}
      onClick={() => {
        const next = !following;
        setFollowing(next);
        start(() => {
          void toggleFollow(handle);
        });
      }}
      className={`k-btn h-9 !px-4 text-[13px] ${
        following ? "!bg-transparent !text-kadr-muted" : "k-btn--primary"
      }`}
    >
      {following ? <Check size={14} /> : <Plus size={14} />}
      {following ? "Following" : "Follow"}
    </button>
  );
}
