import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Aurora } from "@/components/animated/aurora";
import { BlurText } from "@/components/animated/blur-text";
import { Photo } from "@/components/photo";
import { Reveal } from "@/components/animated/reveal";
import { SpotlightCard } from "@/components/animated/spotlight-card";
import { PasswordSignIn } from "@/components/password-signin";
import { Turnstile } from "@/components/turnstile";
import { signInWithGoogle } from "@/lib/data/actions";
import { authUser } from "@/lib/data/db";
import { currentWave } from "@/lib/data/settings";
import { getViewer } from "@/lib/data/session";
import { SHORT_HOST, TAGLINE, profileShareLabel } from "@/lib/site";

const gallery = [
  { src: "/seed/sketch.jpg", label: "Sketch", note: "Week 1" },
  { src: "/seed/massing.jpg", label: "Massing", note: "1:200" },
  { src: "/seed/site.jpg", label: "Site", note: "Lagos" },
];

function steps(shareLabel: string) {
  return [
    ["1", "Post an Update", "Add one to eight images. Tag each one: sketch, model, render or site photo."],
    ["2", "Get feedback", "People reply with a lens: concept, massing, spatial flow, tectonics."],
    ["3", "Share one link", `${shareLabel} shows your top three Projects and your full history.`],
  ];
}

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; invite?: string }>;
}) {
  const { error, invite } = await searchParams;
  const viewer = await getViewer();
  if (viewer?.onboardedAt) redirect("/");
  if (viewer) redirect("/onboarding");
  if (await authUser()) redirect("/onboarding");

  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const shareLabel = profileShareLabel(
    "you",
    host ? `https://${host}` : undefined,
  );
  const inviteNeeded = (await currentWave()) >= 1;
  const showTestSignIn =
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_ALLOW_PASSWORD_SIGNIN === "true";

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <Aurora />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-content flex-col px-6 py-6 md:px-8">
        <header className="k-rise flex items-center justify-between">
          <span className="text-[22px] font-medium tracking-[-0.03em]">Kadr</span>
          <Link
            href="/welcome#how"
            className="k-btn k-btn--ghost h-9 !px-3 text-bodySm text-kadr-muted"
          >
            How it works
          </Link>
        </header>

        <section className="flex flex-1 flex-col justify-center gap-8 py-10">
          <h1 className="max-w-[18ch] text-display">
            <span className="block text-kadr-ink">
              <BlurText text="Architecture" />
            </span>
            <span className="block text-kadr-muted">
              <BlurText text="process, shared." delay={0.18} />
            </span>
          </h1>

          <Reveal delay={0.25}>
            <p className="max-w-[46ch] text-body text-kadr-muted">
              Post the sketches, models and drawings behind your work. Get feedback.
              Share one link.
            </p>
          </Reveal>

          <div className="grid grid-cols-3 gap-3">
            {gallery.map((tile, index) => (
              <Reveal key={tile.label} delay={0.15 + index * 0.1}>
                <figure className="k-media group relative aspect-[4/5]">
                  <Photo
                    src={tile.src}
                    alt={tile.label}
                    sizes="(max-width: 768px) 33vw, 220px"
                    priority={index === 0}
                    className="h-full w-full object-cover transition-transform duration-700 ease-kadr group-hover:scale-[1.06]"
                  />
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 p-2.5 transition-transform duration-500 ease-kadr group-hover:-translate-y-1">
                    <span className="block truncate text-[12.5px] leading-tight text-kadr-ink">
                      {tile.label}
                    </span>
                    <span className="block truncate text-[10.5px] leading-tight text-kadr-muted">
                      {tile.note}
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.2}>
            <form action={signInWithGoogle} className="max-w-[420px] space-y-3">
              {inviteNeeded && (
                <label className="block">
                  <span className="mb-1.5 block text-[12px] text-kadr-muted">
                    Invite code
                  </span>
                  <input
                    name="invite"
                    defaultValue={invite ?? ""}
                    maxLength={32}
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="KADR-XXXX"
                    className="h-11 w-full rounded-chip border border-white/10 bg-white/[0.04] px-3 text-[14px] placeholder:text-kadr-faint focus:border-white/30 focus:outline-none"
                  />
                  <span className="mt-1 block text-[11.5px] text-kadr-faint">
                    Beta needs a code. Ask the person who invited you.
                  </span>
                </label>
              )}
              <Turnstile />
              <button
                type="submit"
                className="k-btn k-btn--primary k-shimmer group h-11 w-full !px-6 text-[14px]"
              >
                Create your Profile
                <ArrowRight
                  size={15}
                  strokeWidth={2}
                  className="transition-transform duration-300 group-hover:translate-x-0.5"
                />
              </button>
              <p className="text-[11.5px] text-kadr-faint">
                Use your Google account. It takes one minute.
              </p>
            </form>

            <div className="mt-3">
              <Link href="/" className="k-btn h-11 w-full text-[14px] sm:w-auto sm:!px-6">
                See the feed first
              </Link>
            </div>
          </Reveal>

          <p className="max-w-[44ch] text-[12px] leading-relaxed text-kadr-faint">
            A lens is a focus area for feedback. Examples: concept, massing,
            tectonics. Anyone can read public Profiles.
          </p>

          {showTestSignIn && <PasswordSignIn />}

          {(error === "auth" || error === "turnstile") && (
            <p className="max-w-[44ch] rounded-sheet border border-kadr-pink/30 bg-kadr-pink/10 px-4 py-3 text-[12.5px] text-kadr-pink">
              {error === "turnstile"
                ? "Verification failed. Retry."
                : "Sign-in did not finish. Try again."}
            </p>
          )}
        </section>

        <section id="how" className="grid gap-3 pb-10 sm:grid-cols-3">
          {steps(shareLabel).map(([n, title, body], index) => (
            <Reveal key={n} delay={index * 0.08}>
              <SpotlightCard
                color={index === 1 ? "rgba(184,194,112,0.16)" : "rgba(255,125,189,0.16)"}
                className="k-card h-full transition-transform duration-500 ease-kadr hover:-translate-y-1"
              >
                <span className="block text-[44px] leading-none text-white/10 transition-colors duration-500 group-hover:text-white/25">
                  {n}
                </span>
                <h2 className="mt-6 text-h3">{title}</h2>
                <p className="mt-2 text-bodySm text-kadr-muted">{body}</p>
              </SpotlightCard>
            </Reveal>
          ))}
        </section>

        <footer className="k-safe-bottom flex flex-col gap-2 border-t border-white/5 pt-5 text-[12px] text-kadr-faint sm:flex-row sm:justify-between">
          <span>{TAGLINE} 18+ only in beta.</span>
          <span>getkadr.com · {SHORT_HOST}</span>
        </footer>
      </div>
    </main>
  );
}
