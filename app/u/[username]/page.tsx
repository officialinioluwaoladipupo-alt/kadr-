import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Link2, Lock, Mail, MapPin, MessageCircle, Pencil } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BlockButton } from "@/components/block-button";
import { CountUp } from "@/components/animated/count-up";
import { Reveal } from "@/components/animated/reveal";
import { BottomNav } from "@/components/bottom-nav";
import { PinButton } from "@/components/pin-button";
import { ReportSheet } from "@/components/report-sheet";
import { FollowButton } from "@/components/follow-button";
import { ShareProfileButton } from "@/components/share-profile-button";
import { UpdateCard } from "@/components/update-card";
import { parseContact } from "@/lib/contact";
import { getProfile } from "@/lib/data/queries";
import { getViewer } from "@/lib/data/session";
import {
  DESCRIPTION,
  SITE_NAME,
  previewImage,
  profileCanonicalUrl,
  profileShareUrl,
} from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const data = await getProfile(username.toLowerCase());
  if (!data) return { title: "Profile not found" };

  const { profile, projects } = data;
  const detail = [profile.role, profile.affiliation, profile.city]
    .filter(Boolean)
    .join(" · ");
  const title = `${profile.name} (@${profile.handle})`;
  const description =
    profile.bio?.trim() ||
    (detail ? `${detail}. Process work and critique on Kadr.` : DESCRIPTION);
  const image = previewImage(
    projects.find((project) => project.privacy === "public")?.cover,
  );
  const url = profileShareUrl(profile.handle);

  return {
    title,
    description,
    alternates: { canonical: profileCanonicalUrl(profile.handle) },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "profile",
      images: image ? [{ url: image, alt: `Work by ${profile.name} on Kadr` }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const viewer = await getViewer();
  const data = await getProfile(username.toLowerCase(), viewer ?? undefined);
  if (!data) notFound();

  const { profile, projects, updates, followers, following, isFollowing, isSelf } = data;
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const shareLabel = profileShareUrl(
    profile.handle,
    host ? `https://${host}` : undefined,
  ).replace(/^https?:\/\//, "");
  const contact = parseContact(profile.contact);
  const ContactIcon =
    contact?.kind === "whatsapp" ? MessageCircle : contact?.kind === "email" ? Mail : Link2;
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
            <strong className="text-kadr-ink">
              <CountUp value={followers} />
            </strong>{" "}
            followers
          </span>
          <span>
            <strong className="text-kadr-ink">
              <CountUp value={following} />
            </strong>{" "}
            following
          </span>
          <span>
            <strong className="text-kadr-ink">
              <CountUp value={updates.length} />
            </strong>{" "}
            Updates
          </span>
        </div>

        {!viewer ? (
          <p className="mt-4 flex items-center gap-2 text-[12.5px] text-kadr-muted">
            <Link2 size={13} strokeWidth={1.6} />
            <Link href="/welcome" className="underline decoration-white/20 underline-offset-4">
              Sign in to see contact
            </Link>
          </p>
        ) : contact ? (
          <p className="mt-4 flex items-center gap-2 text-[12.5px] text-kadr-muted">
            <ContactIcon size={13} strokeWidth={1.6} />
            <a
              href={contact.href}
              target="_blank"
              rel="noreferrer noopener"
              className="underline decoration-white/20 underline-offset-4"
            >
              {contact.label}
            </a>
          </p>
        ) : null}

        <p className="mt-2 text-[12px] text-kadr-faint">{shareLabel}</p>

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
              {pinned.map((project, index) => (
                <Reveal key={project.id} delay={index * 0.07} y={14}>
                <div
                  className="group h-full overflow-hidden rounded-media border border-white/10 bg-white/[0.03] transition-colors duration-300 hover:border-white/20"
                >
                  <Link
                    href={`/p/${profile.handle}/${project.slug}`}
                    className="group block"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={project.cover}
                      alt=""
                      className="aspect-[4/3] w-full object-cover transition-transform duration-700 ease-kadr group-hover:scale-[1.05]"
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
                  {isSelf && (
                    <div className="border-t border-white/5 px-3 py-2">
                      <PinButton id={project.id} pinned={Boolean(project.pinned)} />
                    </div>
                  )}
                </div>
                </Reveal>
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
                <li key={project.id} className="flex items-center gap-3 py-3">
                  <Link
                    href={`/p/${profile.handle}/${project.slug}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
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
                  {isSelf && (
                    <PinButton id={project.id} pinned={false} />
                  )}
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
