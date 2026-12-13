import { redirect } from "next/navigation";
import { viewerProfile } from "./db";
import type { Profile } from "./types";

/** The signed-in Profile, or null for a guest. */
export async function getViewer(): Promise<Profile | null> {
  return viewerProfile();
}

/** Signed-in pages call this. No session sends the visitor to Welcome. */
export async function requireViewer(from?: string): Promise<Profile> {
  const viewer = await getViewer();
  if (!viewer)
    redirect(from ? `/welcome?next=${encodeURIComponent(from)}` : "/welcome");
  return viewer;
}

/** A signed-in user who has not finished Onboarding cannot go further. */
export async function requireOnboarded(): Promise<Profile> {
  const viewer = await requireViewer();
  if (!viewer.onboardedAt) redirect("/onboarding");
  return viewer;
}
