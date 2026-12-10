import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock, MapPin, Pencil, Share2 } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BlockButton } from "@/components/block-button";
import { BottomNav } from "@/components/bottom-nav";
import { ReportSheet } from "@/components/report-sheet";
import { FollowButton } from "@/components/follow-button";
import { ShareProfileButton } from "@/components/share-profile-button";
import { UpdateCard } from "@/components/update-card";
import { getProfile } from "@/lib/data/queries";
import { getViewer } from "@/lib/data/session";
import { shortLink } from "@/lib/format";

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const viewer = await getViewer();
  const data = await getProfile(username.toLowerCase(), viewer?.handle);
  if (!data) notFound();

  const { profile, projects, updates, followers, following, isFollowing, isSelf } = data;
  const pinned = projects.filter((p) => p.pinned).slice(0, 3);
  const history = projects.filter((p) => !p.pinned);

  return (
    <main className="min-h-dvh pb-28">
      <div className="mx-auto w-full max-w-[620px] px-5 pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Avatar profile={profile} size={64} />
            <div>
              <h1 className="text-[24px] leading-tight">{profile.name}</h1>
              <p className="text-[13px] text-kadr-muted">@{profile.handle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isSelf ? (
              <>
                <Link
                  href="/settings"
                  aria-label="Edit Profile"
                  className="k-btn k-btn--ghost h-9 w-9 !px-0"
                >
                  <Pencil size={16} strokeWidth={1.6} />
                </Link>
                <ShareProfileButton handle={profile.handle} />
              </>
            ) : (
              <>
                <ShareProfileButton handle={profile.handle} />
                <FollowButton
                  handle={profile.handle}
                  initial={isFollowing}
                  signedIn={Boolean(viewer)}
                />
              </>
            )}
          </div>
        </div>

        <p className="mt-4 text-[13px] text-kadr-muted">
          {profile.role}
          {profile.affiliation ? ` · ${profile.affiliation}` : ""}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-[12px] text-kadr-faint">
          <MapPin size={13} strokeWidth={1.6} />
          {profile.city ?? "No city yet"} · joined{" "}
          {new Date(profile.joinedAt).getFullYear()}
        </p>

        {profile.bio && (
          <p className="mt-3 max-w-[52ch] text-[14px] leading-relaxed text-kadr-muted">
            {profile.bio}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {profile.openToWork && (
            <span className="rounded-pill bg-kadr-lime/20 px-3 py-1 text-[12px] text-kadr-lime">
              Open to work
            </span>
          )}
          {profile.workTags.map((tag) => (
            <span key={tag} className="k-chip">
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-4 text-[12px] text-kadr-faint">
          <span>
            <strong className="text-kadr-ink">{followers}</strong> followers
          </span>
          <span>
            <strong className="text-kadr-ink">{following}</strong> following
          </span>
          <span>
            <strong className="text-kadr-ink">{updates.length}</strong> Updates
          </span>
        </div>

        {profile.contact ? (
          <p className="mt-4 flex items-center gap-2 text-[12.5px] text-kadr-muted">
            <Share2 size={13} strokeWidth={1.6} />
            {viewer ? (
              <a
                href={profile.contact}
                target="_blank"
                rel="noreferrer noopener"
                className="underline decoration-white/20 underline-offset-4"
              >
                {profile.contact.replace(/^https?:\/\//, "")}
              </a>
            ) : (
              <Link href="/welcome" className="underline decoration-white/20 underline-offset-4">
                Sign in to see contact
              </Link>
            )}
          </p>
        ) : null}

        <p className="mt-2 text-[12px] text-kadr-faint">{shortLink(profile.handle)}</p>

        {viewer && !isSelf && (
          <div className="mt-3 flex items-center gap-4">
            <ReportSheet targetType="profile" targetId={profile.handle} />
            <BlockButton handle={profile.handle} />
          </div>
        )}

        {pinned.length > 0 && (
          <section className="mt-6">
            <h2 className="text-label uppercase tracking-[0.08em] text-kadr-faint">
              Pinned Projects
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {pinned.map((project) => (
                <Link
                  key={project.id}
                  href={`/p/${profile.handle}/${project.slug}`}
                  className="group block overflow-hidden rounded-media border border-white/10 bg-white/[0.03]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={project.cover}
                    alt=""
                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="p-3">
                    <p className="flex items-center gap-1.5 text-[14px] font-medium">
                      {project.title}
                      {project.privacy === "profile_only" && (
                        <Lock size={12} className="text-kadr-faint" strokeWidth={1.8} />
                      )}
                    </p>
                    <p className="text-[11px] text-kadr-faint">
                      {project.updateCount} Updates
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {history.length > 0 && (
          <section className="mt-7">
            <h2 className="text-label uppercase tracking-[0.08em] text-kadr-faint">
              Project history
            </h2>
            <ul className="mt-2 divide-y divide-white/5">
              {history.map((project) => (
                <li key={project.id}>
                  <Link
                    href={`/p/${profile.handle}/${project.slug}`}
                    className="flex items-center gap-3 py-3"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={project.cover}
                      alt=""
                      className="h-14 w-12 rounded-chip object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px]">{project.title}</p>
                      <p className="truncate text-[11.5px] text-kadr-faint">
                        {project.updateCount} Updates
                        {project.privacy === "profile_only" ? " · Profile only" : ""}
                      </p>
                    </div>
                    <span className="text-[11px] text-kadr-faint">
                      {new Date(project.updatedAt).getFullYear()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-7">
          <h2 className="text-label uppercase tracking-[0.08em] text-kadr-faint">
            Updates
          </h2>
          {updates.length === 0 ? (
            <div className="mt-3 rounded-card border border-white/10 bg-white/[0.03] p-5">
              <p className="text-[14px]">
                {isSelf ? "Post your first Update." : "No Updates yet."}
              </p>
              {isSelf && (
                <Link href="/new" className="k-btn k-btn--primary mt-3 h-9 !px-4 text-[13px]">
                  New Update
                </Link>
              )}
            </div>
          ) : (
            <div className="mt-1">
              {updates.map((card) => (
                <UpdateCard key={card.id} card={card} viewer={viewer?.handle} />
              ))}
            </div>
          )}
        </section>
      </div>

      {viewer && <BottomNav handle={viewer.handle} />}
    </main>
  );
}
