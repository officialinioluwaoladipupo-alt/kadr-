"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { motion } from "motion/react";
import {
  Bookmark,
  Check,
  Heart,
  Link2,
  MessageCircle,
} from "lucide-react";
import { Avatar } from "@/components/avatar";
import { ReportSheet } from "@/components/report-sheet";
import { SignInSheet } from "@/components/signin-sheet";
import { ZoomViewer } from "@/components/zoom-viewer";
import { toggleLike, toggleSave } from "@/lib/data/actions";
import type { FeedCard } from "@/lib/data/queries";
import { compactCount, timeAgo } from "@/lib/format";

export function UpdateCard({
  card,
  viewer,
  showProject = true,
  href,
}: {
  card: FeedCard;
  viewer?: string;
  showProject?: boolean;
  href?: string;
}) {
  const [liked, setLiked] = useState(card.liked);
  const [likes, setLikes] = useState(card.likeCount);
  const [saved, setSaved] = useState(card.saved);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [shot, setShot] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const [askSignIn, setAskSignIn] = useState(false);
  const [pending, start] = useTransition();
  const pathname = usePathname();

  const projectHref =
    href ?? `/p/${card.author.handle}/${card.project.slug}`;
  const long = card.caption.length > 150;

  function like() {
    if (!viewer) {
      setAskSignIn(true);
      return;
    }
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    start(() => {
      void toggleLike(card.id, next);
    });
  }

  function save() {
    if (!viewer) {
      setAskSignIn(true);
      return;
    }
    const next = !saved;
    setSaved(next);
    start(() => {
      void toggleSave(card.id, next);
    });
  }

  async function share() {
    const url = `${window.location.origin}${projectHref}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: card.project.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* the user dismissed the share sheet */
    }
  }

  return (
    <article className="border-t border-white/5 py-5">
      <header className="flex items-center gap-3">
        <Link href={`/u/${card.author.handle}`} aria-label={card.author.name}>
          <Avatar profile={card.author} size={34} />
        </Link>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14px] font-medium">
            <Link href={`/u/${card.author.handle}`} className="hover:underline">
              {card.author.name}
            </Link>
          </p>
          <p
            className="truncate text-[12px] text-kadr-faint"
            suppressHydrationWarning
          >
            @{card.author.handle} · {timeAgo(card.createdAt)}
          </p>
        </div>
        {showProject && (
          <Link
            href={projectHref}
            className="max-w-[45%] truncate rounded-pill border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-kadr-muted"
          >
            {card.project.title}
          </Link>
        )}
      </header>

      <div className="relative mt-3">
        <div
          className="k-media relative flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(event) => {
            const el = event.currentTarget;
            const index = Math.round(el.scrollLeft / el.clientWidth);
            setShot(Math.min(card.images.length - 1, Math.max(0, index)));
          }}
        >
          {card.images.map((image, index) => {
            const alt = image.caption ?? `${card.project.title}, image ${index + 1}`;
            const media = (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image.src}
                alt={alt}
                className="aspect-[4/5] w-full bg-kadr-surface2 object-cover transition-transform duration-700 ease-kadr hover:scale-[1.02]"
                loading="lazy"
              />
            );
            return (
              <div
                key={`${card.id}-${index}`}
                className="w-full shrink-0 snap-center"
              >
                {image.zoomable ? (
                  <button
                    type="button"
                    onClick={() => setZoom(index)}
                    aria-label={`Zoom ${alt}`}
                    className="block w-full text-left"
                  >
                    {media}
                  </button>
                ) : (
                  media
                )}
              </div>
            );
          })}
        </div>

        {card.images.length > 1 && (
          <>
            <div className="absolute right-3 top-3 rounded-pill bg-black/55 px-2 py-0.5 text-[11px] text-white/80 backdrop-blur">
              {shot + 1}/{card.images.length}
            </div>
            <div className="mt-2 flex justify-center gap-1.5">
              {card.images.map((_, index) => (
                <span
                  key={index}
                  className={`h-1 rounded-pill transition-all ${
                    index === shot ? "w-5 bg-white/80" : "w-1.5 bg-white/25"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <p className="mt-2 text-[11px] uppercase tracking-[0.06em] text-kadr-faint">
        {card.images[shot]?.medium}
        {card.images[shot]?.caption ? ` · ${card.images[shot].caption}` : ""}
      </p>

      <p
        className={`mt-2 whitespace-pre-line text-[14px] leading-relaxed text-kadr-muted ${
          !expanded && long ? "line-clamp-3" : ""
        }`}
      >
        {card.caption}
      </p>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 text-[12px] text-kadr-ink/80 underline decoration-white/20 underline-offset-4"
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      )}

      <footer className="mt-3 flex items-center gap-5 text-[12px] text-kadr-muted">
        <motion.button
          type="button"
          onClick={like}
          disabled={pending}
          aria-pressed={liked}
          whileTap={{ scale: 0.88 }}
          className="inline-flex items-center gap-1.5 hover:text-kadr-ink"
        >
          <motion.span
            animate={liked ? { scale: [1, 1.45, 1] } : { scale: 1 }}
            transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
            className="inline-flex"
          >
            <Heart
              size={17}
              strokeWidth={1.6}
              className={liked ? "fill-kadr-pink text-kadr-pink" : ""}
            />
          </motion.span>
          {compactCount(Math.max(0, likes))}
        </motion.button>

        <Link
          href={`${projectHref}#critique`}
          className="inline-flex items-center gap-1.5 hover:text-kadr-ink"
        >
          <MessageCircle size={17} strokeWidth={1.6} />
          {compactCount(card.critiqueCount)}
        </Link>

        <button
          type="button"
          onClick={save}
          disabled={pending}
          aria-pressed={saved}
          className="inline-flex items-center gap-1.5 hover:text-kadr-ink"
        >
          {saved ? (
            <Bookmark size={17} className="fill-white/80" strokeWidth={1.6} />
          ) : (
            <Bookmark size={17} strokeWidth={1.6} />
          )}
          {saved ? "Saved" : "Save"}
        </button>

        <button
          type="button"
          onClick={share}
          className="ml-auto inline-flex items-center gap-1.5 hover:text-kadr-ink"
        >
          {copied ? <Check size={16} /> : <Link2 size={16} strokeWidth={1.6} />}
          {copied ? "Copied" : "Share"}
        </button>

        {viewer && viewer !== card.author.handle && (
          <ReportSheet targetType="update" targetId={card.id} />
        )}
      </footer>

      <SignInSheet
        open={askSignIn}
        title="Sign in to like and save."
        next={pathname}
        onClose={() => setAskSignIn(false)}
      />

      {zoom !== null && card.images[zoom] && (
        <ZoomViewer
          src={card.images[zoom].zoomSrc ?? card.images[zoom].src}
          alt={card.images[zoom].caption ?? card.project.title}
          onClose={() => setZoom(null)}
        />
      )}
    </article>
  );
}
