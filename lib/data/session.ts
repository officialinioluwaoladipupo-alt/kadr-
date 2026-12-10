import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { read } from "./store";
import type { Profile } from "./types";

export const SESSION_COOKIE = "kadr_session";

/** The signed-in Profile, or null for a guest. */
export async function getViewer(): Promise<Profile | null> {
  const store = await cookies();
  const handle = store.get(SESSION_COOKIE)?.value;
  if (!handle) return null;
  const profile = await read((db) =>
    db.profiles.find((p) => p.handle === handle),
  );
  return profile ?? null;
}

/** Signed-in pages call this. No session sends the visitor to Welcome. */
export async function requireViewer(from?: string): Promise<Profile> {
  const viewer = await getViewer();
  if (!viewer) redirect(from ? `/welcome?next=${encodeURIComponent(from)}` : "/welcome");
  return viewer;
}

/** A signed-in user who has not finished Onboarding cannot go further. */
export async function requireOnboarded(): Promise<Profile> {
  const viewer = await requireViewer();
  if (!viewer.onboardedAt) redirect("/onboarding");
  return viewer;
}
