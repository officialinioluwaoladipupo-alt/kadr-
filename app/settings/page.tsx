import Link from "next/link";
import { BottomNav } from "@/components/bottom-nav";
import { DeleteAccount } from "@/components/delete-account";
import { ProfileForm } from "@/components/profile-form";
import { UnblockButton } from "@/components/unblock-button";
import { getBlockedProfiles } from "@/lib/data/queries";
import { requireOnboarded } from "@/lib/data/session";
import { signOut } from "@/lib/data/actions";

export default async function SettingsPage() {
  const viewer = await requireOnboarded();
  const blocked = await getBlockedProfiles(viewer.handle);

  return (
    <main className="min-h-dvh pb-28">
      <div className="mx-auto w-full max-w-[560px] px-5 pt-6">
        <h1 className="text-h1">Settings</h1>
        <p className="mt-1 text-[13px] text-kadr-muted">
          Your Profile, your links, your account.
        </p>

        <section className="mt-6">
          <h2 className="text-label uppercase tracking-[0.08em] text-kadr-faint">
            Profile
          </h2>
          <ProfileForm profile={viewer} />
        </section>

        <section className="mt-8">
          <h2 className="text-label uppercase tracking-[0.08em] text-kadr-faint">
            Blocked
          </h2>
          {blocked.length === 0 ? (
            <p className="mt-2 text-[13px] text-kadr-muted">
              You have not blocked anyone.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-white/5">
              {blocked.map((person) => (
                <li key={person.handle} className="flex items-center justify-between py-3">
                  <span className="text-[14px]">
                    {person.name}{" "}
                    <span className="text-[12px] text-kadr-faint">@{person.handle}</span>
                  </span>
                  <UnblockButton handle={person.handle} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-8 space-y-2">
          <h2 className="text-label uppercase tracking-[0.08em] text-kadr-faint">
            Account
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link href={`/u/${viewer.handle}`} className="k-btn h-9 !px-4 text-[13px]">
              View Profile
            </Link>
            <form action={signOut}>
              <button type="submit" className="k-btn h-9 !px-4 text-[13px]">
                Sign out
              </button>
            </form>
          </div>
          <p className="pt-2 text-[12px] text-kadr-faint">
            <Link href="/terms" className="underline decoration-white/20 underline-offset-4">
              Terms
            </Link>{" "}
            ·{" "}
            <Link href="/privacy" className="underline decoration-white/20 underline-offset-4">
              Privacy Policy
            </Link>{" "}
            ·{" "}
            <Link href="/takedown" className="underline decoration-white/20 underline-offset-4">
              Takedown
            </Link>
          </p>
        </section>

        <section className="mt-8">
          <h2 className="text-label uppercase tracking-[0.08em] text-kadr-faint">
            Danger zone
          </h2>
          <DeleteAccount handle={viewer.handle} />
        </section>
      </div>
      <BottomNav handle={viewer.handle} />
    </main>
  );
}
