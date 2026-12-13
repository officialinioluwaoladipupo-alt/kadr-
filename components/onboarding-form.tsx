"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useActionState } from "react";
import { checkHandle, completeOnboarding, type FormState } from "@/lib/data/actions";
import { profileShareLabel } from "@/lib/site";
import { Turnstile } from "./turnstile";

const initial: FormState = {};

const HANDLE_RE = /^[a-z0-9_]{3,20}$/;

function slugName(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 20);
}

export function OnboardingForm({
  initialName,
  initialInvite,
}: {
  initialName: string;
  initialInvite: string;
}) {
  const [state, formAction, pending] = useActionState(completeOnboarding, initial);
  const [name, setName] = useState(initialName === "You" ? "" : initialName);
  const [handle, setHandle] = useState("");
  const [handleTouched, setHandleTouched] = useState(false);
  const [status, setStatus] = useState<"idle" | "checking" | "free" | "taken" | "invalid">(
    "idle",
  );
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [age18, setAge18] = useState(false);
  const [terms, setTerms] = useState(false);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (!handleTouched && name) setHandle(slugName(name));
  }, [handleTouched, name]);

  useEffect(() => {
    if (handle.length < 3) {
      setStatus("idle");
      return;
    }
    let live = true;
    setStatus("checking");
    const timer = setTimeout(async () => {
      const result = await checkHandle(handle);
      if (!live) return;
      setStatus(!result.valid ? "invalid" : result.available ? "free" : "taken");
      setSuggestions(result.suggestions);
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [handle]);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    if (!name.trim()) {
      event.preventDefault();
      setLocalError("Add your name.");
      return;
    }
    if (!HANDLE_RE.test(handle)) {
      event.preventDefault();
      setLocalError("Handles use 3 to 20 lowercase letters, numbers or underscore.");
      return;
    }
    if (!age18) {
      event.preventDefault();
      setLocalError("Kadr is 18+ only. Confirm your age to continue.");
      return;
    }
    if (!terms) {
      event.preventDefault();
      setLocalError("Agree to the Terms and the Privacy Policy to continue.");
      return;
    }
    setLocalError("");
  }

  const error = localError || state.error;

  return (
    <form action={formAction} onSubmit={submit} className="mt-6 space-y-5">
      <Field label="Name" htmlFor="name">
        <input
          id="name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={60}
          autoComplete="name"
          className={inputClass}
          placeholder="Adaeze Okafor"
        />
      </Field>

      <Field label="Handle" htmlFor="handle">
        <div className="flex items-center rounded-chip border border-white/10 bg-white/[0.04] focus-within:border-white/30">
          <span className="pl-3 text-[14px] text-kadr-faint">@</span>
          <input
            id="handle"
            name="handle"
            value={handle}
            onChange={(event) => {
              setHandleTouched(true);
              setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""));
            }}
            minLength={3}
            maxLength={20}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 w-full bg-transparent px-2 text-[14px] focus:outline-none"
            placeholder="adaeze"
          />
        </div>
        <p className="mt-1 min-h-4 text-[11.5px] text-kadr-faint">
          {status === "checking" && "Checking…"}
          {status === "free" && `${profileShareLabel(handle)} is free.`}
          {status === "invalid" && "Use 3 to 20 lowercase letters, numbers or underscore."}
          {status === "taken" && "That handle is taken."}
          {status === "idle" &&
            `${profileShareLabel(handle || "yourname")} · lowercase letters, numbers, underscore`}
        </p>
        {status === "taken" && suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {suggestions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setHandleTouched(true);
                  setHandle(option);
                }}
                className="rounded-pill border border-white/10 px-3 py-1 text-[12px] text-kadr-muted hover:border-white/30 hover:text-kadr-ink"
              >
                @{option}
              </button>
            ))}
          </div>
        )}
      </Field>

      {initialInvite ? (
        <input type="hidden" name="invite" value={initialInvite} />
      ) : (
        <Field label="Invite code" htmlFor="invite">
          <input
            id="invite"
            name="invite"
            maxLength={32}
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            className={inputClass}
            placeholder="KADR-XXXX"
          />
          <p className="mt-1 text-[11.5px] text-kadr-faint">
            Beta needs a code. Ask the person who invited you.
          </p>
        </Field>
      )}

      <div className="space-y-3 rounded-sheet border border-white/10 bg-white/[0.03] p-4">
        <label className="flex items-start gap-3 text-[13px] text-kadr-muted">
          <input
            type="checkbox"
            name="age18"
            checked={age18}
            onChange={(event) => setAge18(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-white"
          />
          I am 18 or older.
        </label>
        <label className="flex items-start gap-3 text-[13px] text-kadr-muted">
          <input
            type="checkbox"
            name="terms"
            checked={terms}
            onChange={(event) => setTerms(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-white"
          />
          <span>
            I agree to the{" "}
            <Link
              href="/terms"
              className="text-kadr-ink underline decoration-white/20 underline-offset-4"
            >
              Terms
            </Link>{" "}
            and the{" "}
            <Link
              href="/privacy"
              className="text-kadr-ink underline decoration-white/20 underline-offset-4"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>
      </div>

      <Turnstile />

      <button
        type="submit"
        disabled={pending}
        className="k-btn k-btn--primary h-11 w-full text-[14px] disabled:opacity-50"
      >
        {pending ? "Creating Profile…" : "Create Profile"}
      </button>

      <p aria-live="polite" className="min-h-5 text-[12.5px] text-kadr-pink">
        {error}
      </p>
    </form>
  );
}

const inputClass =
  "h-11 w-full rounded-chip border border-white/10 bg-white/[0.04] px-3 text-[14px] text-kadr-ink placeholder:text-kadr-faint focus:border-white/30 focus:outline-none";

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[12px] text-kadr-muted">
        {label}
      </label>
      {children}
    </div>
  );
}
