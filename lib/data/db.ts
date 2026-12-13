import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { DEMO_COOKIE, isSupabaseConfigured } from "@/lib/supabase/config";
import { getMockStore } from "./mock-store";
import type { Lens, Medium, Profile, Role } from "./types";

/**
 * Supabase row helpers. The database stores short keys: role `student`,
 * medium `hand_drawn`, lens `spatial_flow`. The UI uses labels.
 */

const ROLE_TO_DB: Record<Role, string> = {
  Student: "student",
  Intern: "intern",
  Architect: "architect",
  Visualiser: "visualiser",
  Studio: "studio",
  Other: "other",
};

const ROLE_FROM_DB: Record<string, Role> = {
  student: "Student",
  intern: "Intern",
  architect: "Architect",
  visualiser: "Visualiser",
  studio: "Studio",
  other: "Other",
};

const MEDIUM_TO_DB: Record<Medium, string> = {
  "Hand-drawn": "hand_drawn",
  "Physical model": "physical_model",
  "CAD / BIM": "cad_bim",
  "Render 3D": "render_3d",
  "Site photo": "site_photo",
  "AI-assisted": "ai_assisted",
};

const MEDIUM_FROM_DB: Record<string, Medium> = {
  hand_drawn: "Hand-drawn",
  physical_model: "Physical model",
  cad_bim: "CAD / BIM",
  render_3d: "Render 3D",
  site_photo: "Site photo",
  ai_assisted: "AI-assisted",
};

const LENS_TO_DB: Record<Lens, string> = {
  Concept: "concept",
  "Spatial flow": "spatial_flow",
  Massing: "massing",
  "Climate and site": "climate_site",
  Tectonics: "tectonics",
  Praise: "praise",
};

const LENS_FROM_DB: Record<string, Lens> = Object.fromEntries(
  Object.entries(LENS_TO_DB).map(([label, key]) => [key, label as Lens]),
) as Record<string, Lens>;

export const REPORT_REASONS: Record<string, string> = {
  Spam: "spam",
  Harassment: "harassment",
  Copyright: "copyright",
  "Private information": "private_info",
  Other: "other",
};

export function roleToDb(role: Role): string {
  return ROLE_TO_DB[role] ?? "other";
}

export function roleFromDb(key: string): Role {
  return ROLE_FROM_DB[key] ?? "Other";
}

export function mediumToDb(medium: Medium): string {
  return MEDIUM_TO_DB[medium] ?? "hand_drawn";
}

export function mediumFromDb(key: string): Medium {
  return MEDIUM_FROM_DB[key] ?? "Hand-drawn";
}

export function lensToDb(lens: Lens): string | null {
  return LENS_TO_DB[lens] ?? null;
}

export function lensFromDb(key: string | null): Lens | undefined {
  return key ? LENS_FROM_DB[key] : undefined;
}

/** Public Profile columns. Guests may not select `contact_url`. */
export const PROFILE_COLUMNS =
  "id,handle,display_name,role,affiliation,city,open_to_work,work_tags,bio,onboarded_at,created_at";

export interface ProfileRow {
  id: string;
  handle: string;
  display_name: string;
  role: string;
  affiliation: string | null;
  city: string | null;
  open_to_work: boolean;
  work_tags: string[];
  bio: string | null;
  onboarded_at: string | null;
  created_at: string;
  contact_url?: string | null;
}

export function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    handle: row.handle,
    name: row.display_name,
    role: ROLE_FROM_DB[row.role] ?? "Other",
    affiliation: row.affiliation ?? undefined,
    city: row.city ?? undefined,
    openToWork: row.open_to_work,
    workTags: row.work_tags ?? [],
    contact: row.contact_url ?? undefined,
    bio: row.bio ?? undefined,
    onboardedAt: row.onboarded_at,
    joinedAt: row.created_at,
  };
}

export async function serverClient() {
  return createClient();
}

function fromProfile(profile: Profile): ProfileRow {
  return {
    id: profile.id,
    handle: profile.handle,
    display_name: profile.name,
    role: roleToDb(profile.role),
    affiliation: profile.affiliation ?? null,
    city: profile.city ?? null,
    open_to_work: profile.openToWork,
    work_tags: profile.workTags,
    bio: profile.bio ?? null,
    onboarded_at: profile.onboardedAt,
    created_at: profile.joinedAt,
    contact_url: profile.contact ?? null,
  };
}

/** The signed-in auth user, or null. */
export async function authUser() {
  if (!isSupabaseConfigured()) {
    const store = await cookies();
    const id = store.get(DEMO_COOKIE)?.value;
    if (!id) return null;
    const profile = getMockStore().profiles.find((p) => p.id === id);
    return {
      id,
      user_metadata: { full_name: profile?.name ?? "" },
    };
  }
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user;
}

/** The signed-in Profile row, or null before Onboarding. */
export async function viewerProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured()) {
    const store = await cookies();
    const id = store.get(DEMO_COOKIE)?.value;
    if (!id) return null;
    return getMockStore().profiles.find((p) => p.id === id) ?? null;
  }
  const supabase = await createClient();
  // getClaims() checks the cookie itself, so there is no call to the auth
  // server on each page load.
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) return null;
  const { data } = await supabase
    .from("profiles")
    .select(`${PROFILE_COLUMNS},contact_url`)
    .eq("id", userId)
    .maybeSingle();
  if (!data) return null;
  return toProfile(data as ProfileRow);
}

/** Handle to Profile row. Returns null for a missing or blocked Profile. */
export async function profileRowByHandle(handle: string) {
  if (!isSupabaseConfigured()) {
    const profile = getMockStore().profiles.find(
      (p) => p.handle === handle.toLowerCase(),
    );
    return profile ? fromProfile(profile) : null;
  }
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("handle", handle.toLowerCase())
    .maybeSingle();
  return (data as ProfileRow | null) ?? null;
}
