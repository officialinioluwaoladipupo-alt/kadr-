"use client";

import { useActionState } from "react";
import { signInWithPassword, type FormState } from "@/lib/data/actions";

const initial: FormState = {};

/** Local tests only. The app turns this on with NEXT_PUBLIC_ALLOW_PASSWORD_SIGNIN. */
export function PasswordSignIn() {
  const [state, formAction, pending] = useActionState(signInWithPassword, initial);

  return (
    <form action={formAction} className="mt-4 max-w-[320px] space-y-2 rounded-sheet border border-white/10 bg-white/[0.03] p-4">
      <p className="text-[11px] uppercase tracking-[0.08em] text-kadr-faint">
        Test sign-in
      </p>
      <input
        name="email"
        type="email"
        required
        placeholder="ada@kadr.demo"
        className="h-10 w-full rounded-chip border border-white/10 bg-white/[0.04] px-3 text-[13px] focus:border-white/30 focus:outline-none"
      />
      <input
        name="password"
        type="password"
        required
        placeholder="Password"
        className="h-10 w-full rounded-chip border border-white/10 bg-white/[0.04] px-3 text-[13px] focus:border-white/30 focus:outline-none"
      />
      <button
        type="submit"
        disabled={pending}
        className="h-9 w-full rounded-chip border border-white/15 text-[12.5px] disabled:opacity-50"
      >
        {pending ? "Signing in…" : "Sign in with email"}
      </button>
      <p aria-live="polite" className="min-h-4 text-[11.5px] text-kadr-pink">
        {state.error ?? ""}
      </p>
    </form>
  );
}
