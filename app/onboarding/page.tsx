import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/onboarding-form";
import { getViewer } from "@/lib/data/session";

export default async function OnboardingPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  if (viewer.onboardedAt) redirect(`/u/${viewer.handle}`);

  return (
    <main className="min-h-dvh">
      <div className="mx-auto w-full max-w-[520px] px-5 py-8">
        <p className="text-label uppercase tracking-[0.08em] text-kadr-faint">
          Step 1 of 1
        </p>
        <h1 className="mt-2 text-h1">
          <span className="block">Make your</span>
          <span className="block text-kadr-muted">Profile.</span>
        </h1>
        <p className="mt-3 text-[13.5px] text-kadr-muted">
          One screen. You can change all of this later.
        </p>

        <OnboardingForm initialName={viewer.name} initialHandle="" />
      </div>
    </main>
  );
}
