import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { Photo } from "@/components/photo";
import { BottomNav } from "@/components/bottom-nav";
import { Reveal } from "@/components/animated/reveal";
import { SegmentedTabs } from "@/components/animated/segmented-tabs";
import { FollowButton } from "@/components/follow-button";
import { UpdateCard } from "@/components/update-card";
import {
  getFeed,
  getOwnUpdateCount,
  getSuggestedProfiles,
} from "@/lib/data/queries";
import { getViewer } from "@/lib/data/session";

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  const { tab, page: pageParam } = await searchParams;
  const viewer = await getViewer();
  if (viewer && !viewer.onboardedAt) redirect("/onboarding");

  const current = tab === "following" ? "following" : "explore";
  const page = Math.max(0, Number(pageParam ?? "0") || 0);
  const { cards, needsCritique, hasMore } = await getFeed(
    viewer ?? undefined,
    current,
    page,
  );
  const [suggested, ownUpdates] = await Promise.all([
    getSuggestedProfiles(viewer ?? undefined),
    viewer ? getOwnUpdateCount(viewer) : Promise.resolve(0),
  ]);
  const isNewMember = Boolean(viewer) && ownUpdates === 0;

  return (
    <main className="min-h-dvh pb-28">
      <div className="mx-auto w-full max-w-[620px] px-5 pt-6">
        <header className="flex items-end justify-between">
          <div>
            <p className="text-label uppercase tracking-[0.08em] text-kadr-faint">
              Kadr
            </p>
            <h1 className="mt-1 text-h1">
              {current === "explore" ? "Explore" : "Following"}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/directory"
              aria-label="Find people"
              className="k-btn k-btn--ghost h-10 w-10 !px-0"
            >
              <Search size={18} strokeWidth={1.6} />
            </Link>
            {!viewer && (
              <Link href="/welcome" className="k-btn h-9 !px-4 text-[13px]">
                Create your Profile
              </Link>
            )}
          </div>
        </header>

        <SegmentedTabs
          layoutKey="feed-tab"
          current={current}
          items={[
            { key: "explore", label: "Explore", href: "/" },
            { key: "following", label: "Following", href: "/?tab=following" },
          ]}
        />

        {!viewer && (
          <p className="mt-4 rounded-sheet border border-white/10 bg-white/[0.03] px-4 py-3 text-[12.5px] text-kadr-muted">
            You are reading as a guest.{" "}
            <Link href="/welcome" className="text-kadr-ink underline decoration-white/20 underline-offset-4">
              Sign in
            </Link>{" "}
            to like, save and critique.
          </p>
        )}

        {isNewMember && current === "explore" && (
          <div className="mt-4 flex items-center gap-3 rounded-sheet border border-white/10 bg-white/[0.04] p-4">
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px]">Post your first Update.</p>
              <p className="text-[11.5px] text-kadr-faint">
                One photo is enough. A caption helps.
              </p>
            </div>
            <Link href="/new" className="k-btn k-btn--primary h-9 !px-4 text-[13px]">
              Start
            </Link>
          </div>
        )}

        {current === "explore" && needsCritique.length > 0 && (
          <section className="mt-6">
            <div className="flex items-baseline justify-between">
              <h2 className="text-h3">Needs a first critique</h2>
              <span className="text-[11px] text-kadr-faint">
                {needsCritique.length} waiting for a critique
              </span>
            </div>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {needsCritique.map((card) => (
                <Link
                  key={card.id}
                  href={`/p/${card.author.handle}/${card.project.slug}#critique`}
                  className="group w-[150px] shrink-0"
                >
                  <Photo
                    src={card.images[0]?.src}
                    alt=""
                    sizes="150px"
                    className="aspect-[4/5] w-full rounded-media border border-white/10 object-cover transition-transform duration-500 ease-kadr group-hover:scale-[1.03]"
                  />
                  <p className="mt-2 truncate text-[13px]">{card.project.title}</p>
                  <p className="truncate text-[11px] text-kadr-faint">
                    @{card.author.handle}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {current === "following" && !viewer && (
          <div className="mt-6 rounded-card border border-white/10 bg-white/[0.03] p-5">
            <h2 className="text-h3">Follow people to fill this.</h2>
            <p className="mt-2 text-[13px] text-kadr-muted">
              Sign in, then follow the people whose process you want to see.
            </p>
            <Link href="/welcome" className="k-btn k-btn--primary mt-4 h-10 !px-5 text-[13px]">
              Create your Profile
            </Link>
          </div>
        )}

        {cards.length === 0 ? (
          <div className="mt-6 rounded-card border border-white/10 bg-white/[0.03] p-5">
            <h2 className="text-h3">
              {current === "following" ? "Follow people to fill this." : "No Updates yet. Be the first today."}
            </h2>
            {viewer && current === "explore" && (
              <Link href="/new" className="k-btn k-btn--primary mt-4 h-10 !px-5 text-[13px]">
                Post your first Update
              </Link>
            )}
            {(current === "following" || !viewer) && (
              <ul className="mt-4 divide-y divide-white/5">
                {suggested.map((person) => (
                  <li key={person.handle} className="flex items-center gap-3 py-3">
                    <Avatar profile={person} size={36} />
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
                      initial={false}
                      signedIn={Boolean(viewer)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <section className="mt-4">
            {cards.map((card, index) => (
              <Reveal key={card.id} delay={Math.min(index, 4) * 0.05} y={14}>
                <UpdateCard
                  card={card}
                  viewer={viewer?.handle}
                  priority={index === 0}
                />
              </Reveal>
            ))}
            <div className="py-8 text-center text-[12px] text-kadr-faint">
              {hasMore ? (
                <Link
                  href={
                    current === "following"
                      ? `/?tab=following&page=${page + 1}`
                      : `/?page=${page + 1}`
                  }
                  className="k-btn h-9 !px-4 text-[12.5px]"
                >
                  More Updates
                </Link>
              ) : (
                <p>You are all caught up.</p>
              )}
            </div>
          </section>
        )}
      </div>

      {viewer && <BottomNav handle={viewer.handle} />}
    </main>
  );
}
