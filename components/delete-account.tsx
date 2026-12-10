"use client";

import { useActionState, useState } from "react";
import { deleteAccount, type FormState } from "@/lib/data/actions";

const initial: FormState = {};

export function DeleteAccount({ handle }: { handle: string }) {
  const [state, formAction, pending] = useActionState(deleteAccount, initial);
  const [step, setStep] = useState(0);

  return (
    <div className="mt-2 rounded-sheet border border-kadr-pink/25 bg-kadr-pink/[0.06] p-4">
      {step === 0 ? (
        <>
          <p className="text-[13.5px] text-kadr-muted">
            This removes your Profile, Projects, Updates, images, Likes and Critiques.
            This cannot be undone.
          </p>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="k-btn mt-3 h-9 !border-kadr-pink/40 !px-4 text-[13px] text-kadr-pink"
          >
            Delete account
          </button>
        </>
      ) : (
        <form action={formAction}>
          <p className="text-[13.5px]">Type @{handle} to confirm.</p>
          <input
            name="handle"
            placeholder={`@${handle}`}
            autoComplete="off"
            className="mt-2 h-10 w-full rounded-chip border border-white/10 bg-black/30 px-3 text-[13.5px] placeholder:text-kadr-faint focus:border-white/30 focus:outline-none"
          />
          <p aria-live="polite" className="mt-2 min-h-4 text-[12px] text-kadr-pink">
            {state.error ?? ""}
          </p>
          <div className="mt-1 flex gap-2">
            <button
              type="submit"
              disabled={pending}
              className="k-btn h-9 !border-kadr-pink/40 !px-4 text-[13px] text-kadr-pink disabled:opacity-50"
            >
              {pending ? "Deleting…" : "Delete for good"}
            </button>
            <button
              type="button"
              onClick={() => setStep(0)}
              className="k-btn k-btn--ghost h-9 !px-4 text-[13px]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
