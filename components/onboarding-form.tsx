"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { completeOnboarding, type FormState } from "@/lib/data/actions";
import { ROLES, WORK_TAGS } from "@/lib/lenses";
import { SHORT_HOST } from "@/lib/site";

const initial: FormState = {};

export function OnboardingForm({
  initialName,
  initialHandle,
}: {
  initialName: string;
  initialHandle: string;
}) {
  const [state, formAction, pending] = useActionState(completeOnboarding, initial);
  const [handle, setHandle] = useState(initialHandle);
  const [openToWork, setOpenToWork] = useState(false);

  return (
    <form action={formAction} className="mt-6 space-y-5">
      <Field label="Name" htmlFor="name">
        <input
          id="name"
          name="name"
          defaultValue={initialName === "You" ? "" : initialName}
          required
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
            onChange={(event) =>
              setHandle(event.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
            }
            required
            minLength={3}
            maxLength={20}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 w-full bg-transparent px-2 text-[14px] focus:outline-none"
            placeholder="adaeze"
          />
        </div>
        <p className="mt-1 text-[11.5px] text-kadr-faint">
          {SHORT_HOST}/@{handle || "yourname"} · lowercase letters, numbers, underscore
        </p>
      </Field>

      <fieldset>
        <legend className="mb-2 text-[12px] text-kadr-muted">Role</legend>
        <div className="flex flex-wrap gap-1.5">
          {ROLES.map((role, index) => (
            <label
              key={role}
              className="cursor-pointer rounded-pill border border-white/10 px-3 py-1.5 text-[13px] text-kadr-muted has-[:checked]:border-transparent has-[:checked]:bg-white has-[:checked]:text-kadr-bg"
            >
              <input
                type="radio"
                name="role"
                value={role}
                defaultChecked={index === 0}
                className="sr-only"
              />
              {role}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="School or firm" htmlFor="affiliation">
          <input
            id="affiliation"
            name="affiliation"
            maxLength={80}
            className={inputClass}
            placeholder="University of Lagos"
          />
        </Field>
        <Field label="City" htmlFor="city">
          <input
            id="city"
            name="city"
            maxLength={60}
            className={inputClass}
            placeholder="Lagos"
          />
        </Field>
      </div>

      <div className="rounded-sheet border border-white/10 bg-white/[0.03] p-4">
        <label className="flex items-center justify-between gap-3">
          <span>
            <span className="block text-[14px]">Open to work</span>
            <span className="block text-[11.5px] text-kadr-faint">
              Shows a badge on your Profile.
            </span>
          </span>
          <input
            type="checkbox"
            name="openToWork"
            checked={openToWork}
            onChange={(event) => setOpenToWork(event.target.checked)}
            className="h-5 w-5 accent-white"
          />
        </label>

        {openToWork && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {WORK_TAGS.map((tag) => (
              <label
                key={tag}
                className="cursor-pointer rounded-pill border border-white/10 px-3 py-1 text-[12px] text-kadr-muted has-[:checked]:border-transparent has-[:checked]:bg-kadr-lime/25 has-[:checked]:text-kadr-ink"
              >
                <input type="checkbox" name="workTags" value={tag} className="sr-only" />
                {tag}
              </label>
            ))}
          </div>
        )}
      </div>

      <Field label="Contact link" htmlFor="contact">
        <input
          id="contact"
          name="contact"
          type="url"
          className={inputClass}
          placeholder="https://your-portfolio.com"
        />
        <p className="mt-1 text-[11.5px] text-kadr-faint">
          One link. Only signed-in people see it.
        </p>
      </Field>

      <Field label="Bio, optional" htmlFor="bio">
        <textarea
          id="bio"
          name="bio"
          rows={3}
          maxLength={280}
          className={`${inputClass} h-auto resize-none py-2.5`}
          placeholder="What you work on."
        />
      </Field>

      <div className="space-y-3 rounded-sheet border border-white/10 bg-white/[0.03] p-4">
        <label className="flex items-start gap-3 text-[13px] text-kadr-muted">
          <input type="checkbox" name="age18" className="mt-0.5 h-4 w-4 accent-white" />
          I am 18 or older.
        </label>
        <label className="flex items-start gap-3 text-[13px] text-kadr-muted">
          <input type="checkbox" name="terms" className="mt-0.5 h-4 w-4 accent-white" />
          <span>
            I agree to the{" "}
            <Link href="/terms" className="text-kadr-ink underline decoration-white/20 underline-offset-4">
              Terms
            </Link>{" "}
            and the{" "}
            <Link href="/privacy" className="text-kadr-ink underline decoration-white/20 underline-offset-4">
              Privacy Policy
            </Link>
            .
          </span>
        </label>
      </div>

      <p aria-live="polite" className="min-h-5 text-[12.5px] text-kadr-pink">
        {state.error ?? ""}
      </p>

      <button
        type="submit"
        disabled={pending}
        className="k-btn k-btn--primary h-11 w-full text-[14px] disabled:opacity-50"
      >
        {pending ? "Creating Profile…" : "Create Profile"}
      </button>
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
