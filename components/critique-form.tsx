"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { addCritique, type FormState } from "@/lib/data/actions";
import { LENSES } from "@/lib/lenses";

const initial: FormState = {};

export function CritiqueForm({ updateId }: { updateId: string }) {
  const [state, formAction, pending] = useActionState(addCritique, initial);
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  // The list above is server-rendered, so ask for it again after a post.
  useEffect(() => {
    if (!state.message) return;
    formRef.current?.reset();
    router.refresh();
  }, [state.message, router]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="mt-3 rounded-sheet border border-white/10 bg-white/[0.03] p-3"
    >
      <input type="hidden" name="updateId" value={updateId} />
      <fieldset className="flex flex-wrap gap-1.5">
        <legend className="mb-2 text-[11px] uppercase tracking-[0.06em] text-kadr-faint">
          Lens, optional
        </legend>
        {LENSES.map((lens) => (
          <label
            key={lens}
            className="cursor-pointer rounded-pill border border-white/10 px-2.5 py-1 text-[12px] text-kadr-muted has-[:checked]:border-transparent has-[:checked]:bg-kadr-lime/25 has-[:checked]:text-kadr-ink"
          >
            <input type="radio" name="lens" value={lens} className="sr-only" />
            {lens}
          </label>
        ))}
      </fieldset>

      <label htmlFor={`body-${updateId}`} className="sr-only">
        Your critique
      </label>
      <textarea
        id={`body-${updateId}`}
        name="body"
        rows={3}
        maxLength={2000}
        placeholder="Say what works, then what to change."
        className="mt-3 w-full resize-none rounded-chip border border-white/10 bg-black/30 px-3 py-2 text-[14px] text-kadr-ink placeholder:text-kadr-faint focus:border-white/30 focus:outline-none"
      />

      <div className="mt-2 flex items-center justify-between gap-3">
        <p
          aria-live="polite"
          className={`text-[12px] ${state.error ? "text-kadr-pink" : "text-kadr-faint"}`}
        >
          {state.error ?? state.message ?? ""}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="k-btn k-btn--primary h-9 !px-4 text-[13px] disabled:opacity-50"
        >
          {pending ? "Posting…" : "Post critique"}
        </button>
      </div>
    </form>
  );
}
