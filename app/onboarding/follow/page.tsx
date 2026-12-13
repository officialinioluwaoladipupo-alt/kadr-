import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { FollowButton } from "@/components/follow-button";
import { getFollowingIds, getSuggestedProfiles } from "@/lib/data/queries";
import { requireOnboarded } from "@/lib/data/session";

export default async function FollowStepPage() {
  const viewer = await requireOnboarded();
  const [people, following] = await Promise.all([
    getSuggestedProfiles(viewer, 8),
    getFollowingIds(viewer),
  ]);
  const followed = new Set(following);

  return (
    <main className="min-h-dvh">
      <div className="mx-auto w-full max-w-[520px] px-5 py-8">
        <h1 className="text-h1">
          <span className="block">Follow people</span>
          <span className="block text-kadr-muted">who post process.</span>
        </h1>
        <p className="mt-3 text-[13.5px] text-kadr-muted">
          Their Updates fill your Following feed. You can change this later.
        </p>

        <ul className="mt-6 divide-y divide-white/5">
          {people.map((person) => (
            <li key={person.handle} className="flex items-center gap-3 py-4">
              <Avatar profile={person} size={44} />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/u/${person.handle}`}
                  className="block truncate text-[14px] font-medium hover:underline"
                >
                  {person.name}
                </Link>
                <p className="truncate text-[12px] text-kadr-faint">
                  @{person.handle} · {person.role}
                  {person.city ? ` · ${person.city}` : ""}
                </p>
              </div>
              <FollowButton
                handle={person.handle}
                initial={followed.has(person.id)}
                signedIn
              />
            </li>
          ))}
        </ul>

        {people.length === 0 && (
          <p className="mt-6 rounded-sheet border border-white/10 bg-white/[0.03] px-4 py-3 text-[13px] text-kadr-muted">
            No Profiles to follow yet. You are early. Post your first Update.
          </p>
        )}

        <div className="mt-6">
          <Link href="/" className="k-btn k-btn--primary h-11 w-full text-[14px]">
            Go to the feed
          </Link>
        </div>
      </div>
    </main>
  );
}
