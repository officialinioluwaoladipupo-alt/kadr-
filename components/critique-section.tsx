import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { CritiqueForm } from "@/components/critique-form";
import { getCritiques } from "@/lib/data/queries";
import type { Profile } from "@/lib/data/types";
import { timeAgo } from "@/lib/format";

export async function CritiqueSection({
  updateId,
  viewer,
  anchor = false,
}: {
  updateId: string;
  viewer?: Profile;
  /** Only one section on a page may hold the #critique anchor. */
  anchor?: boolean;
}) {
  const critiques = await getCritiques(updateId);
  const roots = critiques.filter((c) => !c.parentId);
  const replies = (id: string) => critiques.filter((c) => c.parentId === id);

  function row(critique: (typeof critiques)[number], depth = 0) {
    return (
      <div key={critique.id} className={depth ? "ml-9 mt-3" : "mt-3"}>
        <div className="flex items-center gap-2">
          <Avatar profile={critique.author} size={22} />
          <Link
            href={`/u/${critique.author.handle}`}
            className="text-[13px] font-medium hover:underline"
          >
            {critique.author.name}
          </Link>
          <span className="text-[11px] text-kadr-faint">
            {timeAgo(critique.createdAt)}
          </span>
          {critique.lens && (
            <span className="ml-auto rounded-pill bg-kadr-lime/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.06em] text-kadr-lime">
              {critique.lens}
            </span>
          )}
        </div>
        <p className="mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-kadr-muted">
          {critique.body}
        </p>
        {replies(critique.id).map((reply) => row(reply, depth + 1))}
      </div>
    );
  }

  return (
    <section id={anchor ? "critique" : undefined} className="mt-3">
      {roots.length === 0 ? (
        <p className="mt-2 text-[12px] text-kadr-faint">
          No critiques yet. Ask for one with a lens.
        </p>
      ) : (
        <div className="border-t border-white/5 pt-1">{roots.map((c) => row(c))}</div>
      )}

      {viewer ? <CritiqueForm updateId={updateId} /> : (
        <p className="mt-3 text-[12px] text-kadr-faint">
          <Link href="/welcome" className="underline decoration-white/20 underline-offset-4">
            Sign in
          </Link>{" "}
          to add a critique.
        </p>
      )}
    </section>
  );
}
