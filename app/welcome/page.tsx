import Link from "next/link";
import { redirect } from "next/navigation";
import { signInDemo } from "@/lib/data/actions";
import { getViewer } from "@/lib/data/session";
import { TAGLINE } from "@/lib/site";

const gallery = [
  { src: "/seed/sketch.jpg", label: "Sketch", note: "Concept, week 1" },
  { src: "/seed/massing.jpg", label: "Massing model", note: "Physical, 1:200" },
  { src: "/seed/site.jpg", label: "Site photo", note: "Lagos, afternoon" },
];

export default async function WelcomePage() {
  const viewer = await getViewer();
  if (viewer?.onboardedAt) redirect("/");

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0"
        style={{
          background:
            "radial-gradient(60% 45% at 18% 6%, rgba(76,91,58,0.55), transparent 70%)," +
            "radial-gradient(50% 40% at 88% 24%, rgba(110,138,168,0.30), transparent 70%)," +
            "radial-gradient(40% 35% at 50% 110%, rgba(255,125,189,0.18), transparent 70%)",
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-content flex-col px-6 py-6 md:px-8">
        <header className="flex items-center justify-between">
          <span className="text-[22px] font-medium tracking-[-0.03em]">Kadr</span>
          <Link
            href="/welcome#how"
            className="k-btn k-btn--ghost h-9 !px-3 text-bodySm text-kadr-muted"
          >
            How it works
          </Link>
        </header>

        <section className="flex flex-1 flex-col justify-center gap-8 py-10">
          <h1 className="k-heading-two-tone max-w-[18ch] text-display">
            <span>Architecture</span>
            <span>process, shared.</span>
          </h1>

          <p className="max-w-[46ch] text-body text-kadr-muted">
            Turn sketches, models, drawings and site photos into a Profile. Keep the
            process in order. Get critique with a lens. Share one short link.
          </p>

          <div className="grid grid-cols-3 gap-3">
            {gallery.map((tile) => (
              <figure key={tile.label} className="k-media relative aspect-[4/5]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tile.src}
                  alt={tile.label}
                  className="h-full w-full object-cover"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-3">
                  <span className="block text-bodySm text-kadr-ink">{tile.label}</span>
                  <span className="block text-[11px] text-kadr-muted">{tile.note}</span>
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <form action={signInDemo} className="w-full sm:w-auto">
              <button
                type="submit"
                className="k-btn k-btn--primary h-11 w-full !px-6 text-[14px] sm:w-auto"
              >
                Continue with Google
              </button>
            </form>
            <Link href="/directory" className="k-btn h-11 w-full sm:w-auto sm:!px-6">
              Browse public Profiles
            </Link>
          </div>

          <p className="max-w-[44ch] text-[12px] leading-relaxed text-kadr-faint">
            Demo build: sign-in opens a sample account. Google sign-in and invite codes
            start when the Supabase keys are added. Guests can read public Profiles now.
          </p>
        </section>

        <section id="how" className="grid gap-3 pb-10 sm:grid-cols-3">
          {[
            ["1", "Post an Update", "One to eight images. Tag each one: hand-drawn, model, render, site."],
            ["2", "Get critique", "Threaded feedback, tagged by lens: concept, massing, tectonics."],
            ["3", "Share one link", "kadr.co/@you shows your Top-3 Projects and full history."],
          ].map(([n, title, body]) => (
            <article key={n} className="k-card">
              <span className="block text-[44px] leading-none text-white/10">{n}</span>
              <h2 className="mt-6 text-h3">{title}</h2>
              <p className="mt-2 text-bodySm text-kadr-muted">{body}</p>
            </article>
          ))}
        </section>

        <footer className="k-safe-bottom flex flex-col gap-2 border-t border-white/5 pt-5 text-[12px] text-kadr-faint sm:flex-row sm:justify-between">
          <span>{TAGLINE} 18+ only in beta.</span>
          <span>getkadr.com · kadr.co</span>
        </footer>
      </div>
    </main>
  );
}
