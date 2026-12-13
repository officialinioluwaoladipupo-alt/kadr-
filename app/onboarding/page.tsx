import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/onboarding-form";
import { signOut } from "@/lib/data/actions";
import { authUser } from "@/lib/data/db";
import { getViewer } from "@/lib/data/session";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ invite?: string }>;
}) {
  const viewer = await getViewer();
  if (viewer?.onboardedAt) redirect("/");

  const user = await authUser();
  if (!user) redirect("/welcome");

  const { invite } = await searchParams;
  const meta = (user.user_metadata ?? {}) as { full_name?: string; name?: string };
  const initialName = viewer?.name ?? meta.full_name ?? meta.name ?? "";

  return (
    <main className="min-h-dvh">
      <div className="mx-auto w-full max-w-[520px] px-5 py-8">
        <h1 className="text-h1">
          <span className="block">Create your</span>
          <span className="block text-kadr-muted">Profile.</span>
        </h1>
        <p className="mt-3 text-[13.5px] text-kadr-muted">
          This page is your public portfolio. Name and handle now. The rest can wait.
        </p>

        <OnboardingForm
          initialName={initialName}
          initialInvite={invite ?? ""}
        />

        <form action={signOut} className="mt-6">
          <button
            type="submit"
            className="text-[12px] text-kadr-faint underline decoration-white/20 underline-offset-4"
          >
            Not you? Sign out
          </button>
        </form>
      </div>
    </main>
  );
}
