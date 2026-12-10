import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { UpdateCard } from "@/components/update-card";
import { getSaved } from "@/lib/data/queries";
import { requireOnboarded } from "@/lib/data/session";

export default async function SavedPage() {
  const viewer = await requireOnboarded();
  const cards = await getSaved(viewer.handle);

  return (
    <main className="min-h-dvh pb-28">
      <div className="mx-auto w-full max-w-[620px] px-5 pt-6">
        <h1 className="text-h1">Saved</h1>
        <p className="mt-1 text-[13px] text-kadr-muted">
          Updates you kept. Collections come later.
        </p>

        {cards.length === 0 ? (
          <div className="mt-6 rounded-card border border-white/10 bg-white/[0.03] p-5">
            <p className="text-[14px]">Save Updates to keep them here.</p>
            <Link href="/" className="k-btn k-btn--primary mt-4 h-9 !px-4 text-[13px]">
              Back to the Feed
            </Link>
          </div>
        ) : (
          <div className="mt-3">
            {cards.map((card) => (
              <UpdateCard key={card.id} card={card} viewer={viewer.handle} />
            ))}
          </div>
        )}
      </div>
      <BottomNav handle={viewer.handle} />
    </main>
  );
}
