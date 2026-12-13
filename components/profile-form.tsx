"use client";

import { useActionState, useState } from "react";
import { updateProfile, type FormState } from "@/lib/data/actions";
import { ROLES, WORK_TAGS } from "@/lib/lenses";
import type { Profile } from "@/lib/data/types";

const initial: FormState = {};

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, formAction, pending] = useActionState(updateProfile, initial);
  const [openToWork, setOpenToWork] = useState(profile.openToWork);

  return (
    <form action={formAction} className="mt-3 space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[12px] text-kadr-muted">Name</span>
          <input
            name="name"
            defaultValue={profile.name}
            required
            maxLength={60}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12px] text-kadr-muted">Handle</span>
          <input
            name="handle"
            defaultValue={profile.handle}
            required
            minLength={3}
            maxLength={20}
            autoCapitalize="none"
            spellCheck={false}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12px] text-kadr-muted">Role</span>
          <select name="role" defaultValue={profile.role} className={inputClass}>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12px] text-kadr-muted">School or firm</span>
          <input
            name="affiliation"
            defaultValue={profile.affiliation ?? ""}
            maxLength={80}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12px] text-kadr-muted">City</span>
          <input
            name="city"
            defaultValue={profile.city ?? ""}
            maxLength={60}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[12px] text-kadr-muted">Contact</span>
          <input
            name="contact"
            type="text"
            inputMode="text"
            defaultValue={profile.contact ?? ""}
            className={inputClass}
            placeholder="+234 803 123 4567"
          />
          <span className="mt-1 block text-[11px] text-kadr-faint">
            A phone number with a country code, an email or a link. Only signed-in people see it.
          </span>
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-[12px] text-kadr-muted">Bio</span>
        <textarea
          name="bio"
          defaultValue={profile.bio ?? ""}
          rows={3}
          maxLength={280}
          className={`${inputClass} h-auto resize-none py-2.5`}
        />
      </label>

      <div className="rounded-sheet border border-white/10 bg-white/[0.03] p-4">
        <label className="flex items-center justify-between gap-3">
          <span className="text-[14px]">Open to work</span>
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
                <input
                  type="checkbox"
                  name="workTags"
                  value={tag}
                  defaultChecked={profile.workTags.includes(tag)}
                  className="sr-only"
                />
                {tag}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="k-btn k-btn--primary h-10 !px-5 text-[13px] disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save Profile"}
        </button>
        <p aria-live="polite" className={`text-[12px] ${state.error ? "text-kadr-pink" : "text-kadr-faint"}`}>
          {state.error ?? state.message ?? ""}
        </p>
      </div>
    </form>
  );
}

const inputClass =
  "h-10 w-full rounded-chip border border-white/10 bg-white/[0.04] px-3 text-[13.5px] text-kadr-ink placeholder:text-kadr-faint focus:border-white/30 focus:outline-none";
