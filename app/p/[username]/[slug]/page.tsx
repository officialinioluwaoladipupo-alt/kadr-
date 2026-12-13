import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BottomNav } from "@/components/bottom-nav";
import { CritiqueSection } from "@/components/critique-section";
import { UpdateCard } from "@/components/update-card";
import { getProjectBySlug } from "@/lib/data/queries";
import { getViewer } from "@/lib/data/session";
import { shortDate } from "@/lib/format";
import { SITE_NAME, previewImage, projectCanonicalUrl } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}): Promise<Metadata> {
  const { username, slug } = await params;
  const data = await getProjectBySlug(username.toLowerCase(), slug);
  if (!data) return { title: "Project not found" };

  const { project, owner } = data;
  const isPublic = project.privacy === "public";
  const title = project.title;
  const description =
    project.summary?.trim() ||
    `${owner.name} is tracking this project in progress on Kadr.`;
  const image = previewImage(project.cover);
  const url = projectCanonicalUrl(owner.handle, project.slug);

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: isPublic ? undefined : { index: false, follow: false },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "article",
      images: image
        ? [{ url: image, alt: `${project.title} by ${owner.name} on Kadr` }]
        : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;
  const viewer = await getViewer();
  const data = await getProjectBySlug(username.toLowerCase(), slug, viewer ?? undefined);
  if (!data) notFound();

  const { project, owner, cards } = data;

  return (
    <main className="min-h-dvh pb-28">
      <div className="mx-auto w-full max-w-[620px] px-5 pt-5">
        <Link
          href={`/u/${owner.handle}`}
          className="inline-flex items-center gap-1.5 text-[12px] text-kadr-muted hover:text-kadr-ink"
        >
          <ArrowLeft size={14} strokeWidth={1.7} />
          @{owner.handle}
        </Link>

        <div className="mt-4 overflow-hidden rounded-card border border-white/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={project.cover}
            alt={project.title}
            className="aspect-[4/3] w-full object-cover"
          />
        </div>

        <h1 className="mt-5 text-h1">{project.title}</h1>

        <div className="mt-3 flex items-center gap-3">
          <Avatar profile={owner} size={32} />
          <div className="min-w-0 flex-1">
            <Link
              href={`/u/${owner.handle}`}
              className="block text-[13px] font-medium hover:underline"
            >
              {owner.name}
            </Link>
            <p className="text-[11.5px] text-kadr-faint">
              {owner.role}
              {owner.city ? ` · ${owner.city}` : ""} · started {shortDate(project.createdAt)}
            </p>
          </div>
          {project.privacy === "profile_only" && (
            <span className="inline-flex items-center gap-1 rounded-pill border border-white/10 px-2.5 py-1 text-[11px] text-kadr-muted">
              <Lock size={11} strokeWidth={1.8} /> Profile only
            </span>
          )}
        </div>

        {project.summary && (
          <p className="mt-4 max-w-[54ch] text-[14px] leading-relaxed text-kadr-muted">
            {project.summary}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between border-y border-white/5 py-3 text-[12px] text-kadr-faint">
          <span>{cards.length} Updates</span>
          <span>
            {cards.filter((c) => c.images.some((image) => image.zoomable)).length} with zoom
          </span>
        </div>

        <ol className="relative mt-2">
          {cards.map((card, index) => (
            <li key={card.id} className="relative">
              <div className="flex items-center gap-2 pt-5 text-[11px] uppercase tracking-[0.06em] text-kadr-faint">
                <span className="h-1.5 w-1.5 rounded-full bg-kadr-lime" />
                Update {cards.length - index}
                <span className="text-white/20">·</span>
                <span className="normal-case tracking-normal">
                  {shortDate(card.createdAt)}
                </span>
              </div>
              <UpdateCard
                card={card}
                viewer={viewer?.handle}
                showProject={false}
                href={`/p/${owner.handle}/${project.slug}`}
              />
              <CritiqueSection
                updateId={card.id}
                viewer={viewer ?? undefined}
                anchor={index === 0}
              />
            </li>
          ))}
        </ol>

        {cards.length === 0 && (
          <p className="py-10 text-center text-[13px] text-kadr-faint">
            No Updates in this Project yet.
          </p>
        )}
      </div>

      {viewer && <BottomNav handle={viewer.handle} />}
    </main>
  );
}
