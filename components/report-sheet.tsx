"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { reportTarget } from "@/lib/data/actions";

const REASONS = ["Spam", "Harassment", "Copyright", "Private information", "Other"];

export function ReportSheet({
  targetType,
  targetId,
}: {
  targetType: "profile" | "update" | "critique";
  targetId: string;
}) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-[12px] text-kadr-faint hover:text-kadr-ink"
      >
        <Flag size={13} strokeWidth={1.6} /> Report
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-[420px] rounded-sheet border border-white/10 bg-kadr-surface p-5"
            onClick={(event) => event.stopPropagation()}
          >
            {sent ? (
              <>
                <h2 className="text-h3">Thanks. We will look at this.</h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="k-btn k-btn--primary mt-4 h-9 !px-4 text-[13px]"
                >
                  Close
                </button>
              </>
            ) : (
              <form
                action={async (formData) => {
                  await reportTarget(formData);
                  setSent(true);
                }}
              >
                <h2 className="text-h3">Report this {targetType}</h2>
                <input type="hidden" name="targetType" value={targetType} />
                <input type="hidden" name="targetId" value={targetId} />
                <div className="mt-3 space-y-1.5">
                  {REASONS.map((reason, index) => (
                    <label
                      key={reason}
                      className="flex items-center gap-2 rounded-chip border border-white/10 px-3 py-2 text-[13px] text-kadr-muted has-[:checked]:border-white/30 has-[:checked]:text-kadr-ink"
                    >
                      <input
                        type="radio"
                        name="reason"
                        value={reason}
                        defaultChecked={index === 0}
                        className="accent-white"
                      />
                      {reason}
                    </label>
                  ))}
                </div>
                <textarea
                  name="note"
                  rows={2}
                  maxLength={500}
                  placeholder="Note, optional"
                  className="mt-2 w-full resize-none rounded-chip border border-white/10 bg-black/30 px-3 py-2 text-[13px] placeholder:text-kadr-faint focus:outline-none"
                />
                <div className="mt-3 flex gap-2">
                  <button
                    type="submit"
                    className="k-btn k-btn--primary h-9 !px-4 text-[13px]"
                  >
                    Send report
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="k-btn k-btn--ghost h-9 !px-4 text-[13px]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
