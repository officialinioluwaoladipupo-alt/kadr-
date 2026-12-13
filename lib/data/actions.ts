"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  REPORT_REASONS,
  authUser,
  lensToDb,
  mediumToDb,
  profileRowByHandle,
  roleToDb,
  serverClient,
} from "./db";
import {
  mockAddCritique,
  mockCheckHandle,
  mockCompleteOnboarding,
  mockDeleteAccount,
  mockPublishUpdate,
  mockReportTarget,
  mockSignInWithGoogle,
  mockSignInWithPassword,
  mockSignOut,
  mockToggleBlock,
  mockToggleFollow,
  mockToggleLike,
  mockTogglePin,
  mockToggleSave,
  mockUpdateProfile,
} from "./mock-actions";
import { parseContact } from "../contact";
import { getViewer } from "./session";
import { currentWave, isReadOnly, logEvent } from "./settings";
import { getUsageBytes } from "./usage";
import { QUOTA_BYTES } from "../quota";
import { measureUploads } from "../media/stores";
import { isMediaKey } from "../media/keys";
import { verifyTurnstile } from "../turnstile";
import { safeOrigin } from "../origin";
import type { Lens, Medium, Privacy, Role } from "./types";

const HANDLE_RE = /^[a-z0-9_]{3,20}$/;
const RESERVED = [
  "admin",
  "support",
  "kadr",
  "api",
  "new",
  "u",
  "p",
  "directory",
  "saved",
  "welcome",
  "onboarding",
  "settings",
];

const WORK_TAG_TO_DB: Record<string, string> = {
  SIWES: "siwes",
  NYSC: "nysc",
  Freelance: "freelance",
  "Studio role": "studio",
};

export interface FormState {
  error?: string;
  message?: string;
}

function touch() {
  revalidatePath("/", "layout");
}

async function origin() {
  const store = await headers();
  return safeOrigin(store);
}

async function requestHost() {
  const store = await headers();
  return (store.get("x-forwarded-host") ?? store.get("host") ?? "").trim();
}

/* Auth */

/** Carry the invite code and the return path through Google. */
export async function signInWithGoogle(formData?: FormData) {
  if (
    !(await verifyTurnstile(
      formData?.get("turnstileToken"),
      null,
      await requestHost(),
    ))
  )
    redirect("/welcome?error=turnstile");
  if (!isSupabaseConfigured()) return mockSignInWithGoogle(formData);

  const invite = String(formData?.get("invite") ?? "").trim();
  const back = String(formData?.get("next") ?? "").trim();
  const params = new URLSearchParams();
  if (invite) params.set("invite", invite);
  if (back.startsWith("/") && !back.startsWith("//")) params.set("next", back);
  const query = params.toString();

  const supabase = await serverClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await origin()}/auth/callback${query ? `?${query}` : ""}`,
      queryParams: { access_type: "offline", prompt: "consent" },
    },
  });
  if (error || !data.url) redirect("/welcome?error=auth");
  redirect(data.url);
}

/** Live handle check for Onboarding. */
export async function checkHandle(raw: string): Promise<{
  valid: boolean;
  available: boolean;
  suggestions: string[];
}> {
  if (!isSupabaseConfigured()) return mockCheckHandle(raw);
  const handle = raw.trim().toLowerCase();
  if (!HANDLE_RE.test(handle))
    return { valid: false, available: false, suggestions: [] };
  if (RESERVED.includes(handle))
    return { valid: true, available: false, suggestions: altHandles(handle) };

  const supabase = await serverClient();
  const { data } = await supabase
    .from("profiles")
    .select("handle")
    .eq("handle", handle)
    .maybeSingle();
  return {
    valid: true,
    available: !data,
    suggestions: data ? altHandles(handle) : [],
  };
}

function altHandles(handle: string) {
  const base = handle.replace(/[^a-z0-9_]/g, "").slice(0, 14) || "studio";
  return [`${base}_studio`, `${base}_ng`, `${base}_design`];
}


/** Email and password. Local tests only: set NEXT_PUBLIC_ALLOW_PASSWORD_SIGNIN. */
export async function signInWithPassword(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (process.env.NEXT_PUBLIC_ALLOW_PASSWORD_SIGNIN !== "true")
    return { error: "Email sign-in is off. Use Google." };
  if (!isSupabaseConfigured()) return mockSignInWithPassword(formData);
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Add your email and password." };
  const supabase = await serverClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email or password is wrong." };
  await logEvent("sign_in", { method: "password" });
  const viewer = await getViewer();
  redirect(viewer?.onboardedAt ? "/" : "/onboarding");
}

export async function signOut() {
  if (!isSupabaseConfigured()) return mockSignOut();
  const supabase = await serverClient();
  await supabase.auth.signOut();
  redirect("/welcome");
}

/* Onboarding */

export async function completeOnboarding(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!isSupabaseConfigured()) return mockCompleteOnboarding(formData);
  const supabase = await serverClient();
  const user = await authUser();
  if (!user) return { error: "Your session ended. Sign in again." };

  if (
    !(await verifyTurnstile(
      formData.get("turnstileToken"),
      null,
      await requestHost(),
    ))
  )
    return { error: "Verification failed. Retry." };

  const name = String(formData.get("name") ?? "").trim();
  const handle = String(formData.get("handle") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "Student") as Role;
  const affiliation = String(formData.get("affiliation") ?? "").trim() || null;
  const city = String(formData.get("city") ?? "").trim() || null;
  const contact = String(formData.get("contact") ?? "").trim() || null;
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 280) || null;
  const openToWork = formData.get("openToWork") === "on";
  const workTags = formData
    .getAll("workTags")
    .map((tag) => WORK_TAG_TO_DB[String(tag)])
    .filter((tag): tag is string => Boolean(tag));
  const age18 = formData.get("age18") === "on";
  const terms = formData.get("terms") === "on";

  if (!name || name.length > 60) return { error: "Add your name. Use 60 letters or less." };
  if (!HANDLE_RE.test(handle))
    return { error: "Handles use 3–20 lowercase letters, numbers or underscore." };
  if (RESERVED.includes(handle)) return { error: "That handle is reserved. Try another." };
  if (!age18) return { error: "Kadr is 18+ only. Confirm your age to continue." };
  if (!terms) return { error: "Agree to the Terms and the Privacy Policy to continue." };

  const invite = String(formData.get("invite") ?? "").trim();
  if ((await currentWave()) >= 1) {
    if (!invite) return { error: "Add your invite code." };
    const { data: redeemed, error: inviteError } = await supabase.rpc("redeem_invite", {
      code: invite,
    });
    if (inviteError || !redeemed)
      return { error: "That code is not valid or was already used." };
  }

  const { error } = await supabase.from("profiles").insert({
    id: user.id,
    handle,
    display_name: name,
    role: roleToDb(role),
    affiliation,
    city,
    contact_url: contact,
    bio,
    open_to_work: openToWork,
    work_tags: openToWork ? workTags : [],
    onboarded_at: new Date().toISOString(),
  });

  if (error) {
    if (error.code === "23505")
      return { error: "That handle is taken. Try another one." };
    return { error: "Could not save your Profile. Try again." };
  }

  const { data: versions } = await supabase
    .from("settings")
    .select("key,value")
    .in("key", ["terms_version", "privacy_version"]);
  const version = (key: string) =>
    versions?.find((row) => row.key === key)?.value ?? "2026-12-01";

  await supabase.from("consents").insert([
    { user_id: user.id, kind: "terms", version: version("terms_version") },
    { user_id: user.id, kind: "privacy", version: version("privacy_version") },
    { user_id: user.id, kind: "age_18", version: "18+" },
  ]);

  await logEvent("onboarding_complete", { role: roleToDb(role) });
  touch();
  redirect("/onboarding/follow");
}

/* Profile */

export async function updateProfile(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!isSupabaseConfigured()) return mockUpdateProfile(formData);
  const viewer = await getViewer();
  if (!viewer) return { error: "Your session ended. Sign in again." };

  const name = String(formData.get("name") ?? "").trim();
  const handle = String(formData.get("handle") ?? "").trim().toLowerCase();
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 280) || null;
  const affiliation = String(formData.get("affiliation") ?? "").trim() || null;
  const city = String(formData.get("city") ?? "").trim() || null;
  const rawContact = String(formData.get("contact") ?? "").trim();
  const contact = rawContact ? (parseContact(rawContact)?.href ?? null) : null;
  const role = String(formData.get("role") ?? viewer.role) as Role;
  const openToWork = formData.get("openToWork") === "on";
  const workTags = formData
    .getAll("workTags")
    .map((tag) => WORK_TAG_TO_DB[String(tag)])
    .filter((tag): tag is string => Boolean(tag));

  if (!name) return { error: "Add your name." };
  if (rawContact && !contact)
    return { error: "Contact: add a country code to the number, an email or a link." };
  if (!HANDLE_RE.test(handle)) return { error: "That handle is not valid." };
  if (RESERVED.includes(handle)) return { error: "That handle is reserved." };

  const supabase = await serverClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      handle,
      display_name: name,
      bio,
      affiliation,
      city,
      contact_url: contact,
      role: roleToDb(role),
      open_to_work: openToWork,
      work_tags: openToWork ? workTags : [],
    })
    .eq("id", viewer.id);

  if (error) {
    if (error.code === "23505") return { error: "That handle is taken." };
    return { error: "Could not save. Try again." };
  }
  touch();
  return { message: "Profile saved." };
}

export async function toggleFollow(handle: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return mockToggleFollow(handle);
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const target = await profileRowByHandle(handle);
  if (!target || target.id === viewer.id) return false;
  const supabase = await serverClient();
  const { data: existing } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", viewer.id)
    .eq("followee_id", target.id)
    .maybeSingle();
  if (existing) {
    await supabase
      .from("follows")
      .delete()
      .eq("follower_id", viewer.id)
      .eq("followee_id", target.id);
    touch();
    return false;
  }
  await supabase
    .from("follows")
    .insert({ follower_id: viewer.id, followee_id: target.id });
  await logEvent("follow");
  touch();
  return true;
}

/* Social actions on Updates */

export async function toggleLike(updateId: string, next: boolean) {
  if (!isSupabaseConfigured()) return mockToggleLike(updateId, next);
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const supabase = await serverClient();
  if (next) {
    await supabase
      .from("likes")
      .insert({ user_id: viewer.id, update_id: updateId });
  } else {
      await supabase
    .from("likes")
    .delete()
    .eq("user_id", viewer.id)
    .eq("update_id", updateId);
  }
  if (next) await logEvent("update_liked");
  touch();
}

export async function toggleSave(updateId: string, next: boolean) {
  if (!isSupabaseConfigured()) return mockToggleSave(updateId, next);
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const supabase = await serverClient();
  if (next) {
    await supabase
      .from("saves")
      .insert({ user_id: viewer.id, update_id: updateId });
  } else {
      await supabase
    .from("saves")
    .delete()
    .eq("user_id", viewer.id)
    .eq("update_id", updateId);
  }
  if (next) await logEvent("update_saved");
  touch();
}

export async function addCritique(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!isSupabaseConfigured()) return mockAddCritique(formData);
  const viewer = await getViewer();
  if (!viewer) return { error: "Sign in to critique." };
  if (!viewer.onboardedAt) return { error: "Finish your Profile first." };
  if (await isReadOnly()) return { error: "Kadr is read-only for a short time. Try later." };

  const updateId = String(formData.get("updateId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const lens = String(formData.get("lens") ?? "") as Lens | "";
  const parentId = String(formData.get("parentId") ?? "") || null;

  if (!body) return { error: "Write the critique first." };
  if (body.length > 2000) return { error: "Keep the critique under 2000 characters." };

  const supabase = await serverClient();
  if (parentId) {
    const { data: parent } = await supabase
      .from("critiques")
      .select("update_id")
      .eq("id", parentId)
      .maybeSingle();
    if (!parent || parent.update_id !== updateId)
      return { error: "That reply is not available." };
  }
  const { error } = await supabase.from("critiques").insert({
    update_id: updateId,
    author_id: viewer.id,
    body,
    lens: lens ? lensToDb(lens) : null,
    parent_id: parentId,
  });
  if (error) return { error: "That Update is not available." };
  await logEvent("critique_posted", { lens: lens || "none" });
  touch();
  return { message: "Critique posted." };
}

/* Composer */

export interface PublishImage {
  keyThumb: string;
  keyStandard: string;
  keyZoom?: string | null;
  width?: number;
  height?: number;
  medium: Medium;
  caption?: string;
  zoomable: boolean;
}

export interface PublishInput {
  projectId?: string;
  newProject?: { title: string; privacy: Privacy; summary?: string };
  caption: string;
  images: PublishImage[];
}

function slugify(title: string) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "project"
  );
}

export async function publishUpdate(
  input: PublishInput,
): Promise<{ error?: string; handle?: string; slug?: string }> {
  if (!isSupabaseConfigured()) return mockPublishUpdate(input);
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  if (!viewer.onboardedAt) return { error: "Finish your Profile first." };
  if (await isReadOnly()) return { error: "Kadr is read-only for a short time. Try later." };

  const images = input.images.slice(0, 8);
  if (!images.length) return { error: "Add one image." };
  if (images.filter((i) => i.zoomable).length > 2)
    return { error: "Mark two images as zoomable at most." };
  if (input.caption.length > 600) return { error: "Caption is over 600 characters." };

  if (
    images.some(
      (image) =>
        !isMediaKey(image.keyThumb, viewer.id, "thumb") ||
        !isMediaKey(image.keyStandard, viewer.id, "standard") ||
        (image.zoomable && !isMediaKey(image.keyZoom, viewer.id, "zoom")),
    )
  )
    return { error: "Add the images again. The upload did not finish." };

  // Real bytes, measured from the stores. A client cannot claim a size.
  const measured: { bytes: number; width: number; height: number }[] = [];
  let bytes = 0;
  for (const image of images) {
    const keys = [
      image.keyThumb,
      image.keyStandard,
      ...(image.zoomable && image.keyZoom ? [image.keyZoom] : []),
    ];
    const found = await measureUploads({ userId: viewer.id, keys });
    if (found.length !== keys.length)
      return { error: "Some images did not arrive. Upload them again." };
    const total = found.reduce((sum, file) => sum + file.bytes, 0);
    bytes += total;
    measured.push({
      bytes: total,
      width: Math.min(Math.max(Number(image.width) || 1200, 1), 12_000),
      height: Math.min(Math.max(Number(image.height) || 1200, 1), 12_000),
    });
  }

  const used = await getUsageBytes(viewer.id);
  if (used + bytes > QUOTA_BYTES) {
    await logEvent("quota_blocked", { used_bytes: used });
    return {
      error:
        "This Update passes your 150 MB. Remove an image or delete an old Update.",
    };
  }

  const supabase = await serverClient();
  let projectId = input.projectId;
  let slug = "";

  if (projectId) {
    const { data: project } = await supabase
      .from("projects")
      .select("id,slug,owner_id,cover_image_id")
      .eq("id", projectId)
      .is("deleted_at", null)
      .maybeSingle();
    if (!project || project.owner_id !== viewer.id)
      return { error: "That Project is not yours." };
    slug = project.slug as string;
  } else if (input.newProject) {
    const base = slugify(input.newProject.title);
    const { data: existing } = await supabase
      .from("projects")
      .select("slug")
      .eq("owner_id", viewer.id);
    const taken = new Set((existing ?? []).map((row) => row.slug as string));
    let candidate = base;
    let n = 2;
    while (taken.has(candidate)) candidate = `${base}-${n++}`;
    const { data: created, error } = await supabase
      .from("projects")
      .insert({
        owner_id: viewer.id,
        slug: candidate,
        title: input.newProject.title.slice(0, 80),
        summary: input.newProject.summary?.slice(0, 200) ?? null,
        privacy: input.newProject.privacy,
      })
      .select("id,slug")
      .single();
    if (error || !created) return { error: "Could not start the Project. Try again." };
    projectId = created.id as string;
    slug = created.slug as string;
  } else {
    return { error: "Pick a Project first." };
  }

  const { data: update, error: updateError } = await supabase
    .from("updates")
    .insert({
      project_id: projectId,
      author_id: viewer.id,
      caption: input.caption,
      byte_size: bytes,
    })
    .select("id")
    .single();
  if (updateError || !update) return { error: "Could not post the Update. Try again." };

  const { error: imagesError } = await supabase.from("images").insert(
    images.map((image, position) => ({
      update_id: update.id,
      position,
      key_thumb: image.keyThumb,
      key_standard: image.keyStandard,
      key_zoom: image.zoomable ? (image.keyZoom ?? null) : null,
      bytes: measured[position]?.bytes ?? 0,
      medium: mediumToDb(image.medium),
      caption: image.caption?.slice(0, 140) ?? null,
      width: measured[position]?.width ?? 1200,
      height: measured[position]?.height ?? 1200,
    })),
  );
  if (imagesError) {
    await supabase.from("updates").delete().eq("id", update.id);
    return { error: "Could not save the images. Try again." };
  }

  const { data: firstImage } = await supabase
    .from("images")
    .select("id")
    .eq("update_id", update.id)
    .eq("position", 0)
    .maybeSingle();
  await supabase
    .from("projects")
    .update({ cover_image_id: firstImage?.id ?? null })
    .eq("id", projectId)
    .is("cover_image_id", null);

  await logEvent("update_published", { images: images.length });
  touch();
  return { handle: viewer.handle, slug };
}

/* Pinning */

/** Pin up to three Projects. The database checks the limit too. */
export async function togglePin(projectId: string, next: boolean): Promise<boolean> {
  if (!isSupabaseConfigured()) return mockTogglePin(projectId, next);
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const supabase = await serverClient();

  if (!next) {
    await supabase
      .from("projects")
      .update({ pinned_rank: null })
      .eq("id", projectId)
      .eq("owner_id", viewer.id);
    touch();
    return false;
  }

  const { data } = await supabase
    .from("projects")
    .select("pinned_rank")
    .eq("owner_id", viewer.id)
    .not("pinned_rank", "is", null);
  const used = new Set((data ?? []).map((row) => Number(row.pinned_rank)));
  const free = [1, 2, 3].find((rank) => !used.has(rank));
  if (!free) return false;
  await supabase
    .from("projects")
    .update({ pinned_rank: free })
    .eq("id", projectId)
    .eq("owner_id", viewer.id);
  touch();
  return true;
}

/* Safety */

export async function reportTarget(formData: FormData): Promise<void> {
  if (!isSupabaseConfigured()) return mockReportTarget(formData);
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const rawType = String(formData.get("targetType") ?? "profile");
  const targetType =
    rawType === "update" || rawType === "critique" ? rawType : "profile";
  const rawId = String(formData.get("targetId") ?? "");
  const reasonLabel = String(formData.get("reason") ?? "Other");
  const note = String(formData.get("note") ?? "").slice(0, 500) || null;

  let targetId = rawId;
  if (targetType === "profile") {
    const profile = await profileRowByHandle(rawId);
    if (!profile) return;
    targetId = profile.id;
  }
  if (!targetId) return;

  const supabase = await serverClient();
  await supabase.from("reports").insert({
    reporter_id: viewer.id,
    target_type: targetType,
    target_id: targetId,
    reason: REPORT_REASONS[reasonLabel] ?? "other",
    note,
  });
  touch();
}

export async function toggleBlock(handle: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return mockToggleBlock(handle);
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const target = await profileRowByHandle(handle);
  if (!target || target.id === viewer.id) return false;
  const supabase = await serverClient();
  const { data: existing } = await supabase
    .from("blocks")
    .select("blocked_id")
    .eq("blocker_id", viewer.id)
    .eq("blocked_id", target.id)
    .maybeSingle();
  if (existing) {
    await supabase
      .from("blocks")
      .delete()
      .eq("blocker_id", viewer.id)
      .eq("blocked_id", target.id);
    await supabase
      .from("blocks")
      .delete()
      .eq("blocker_id", target.id)
      .eq("blocked_id", viewer.id);
    touch();
    return false;
  }
  await supabase
    .from("blocks")
    .insert({ blocker_id: viewer.id, blocked_id: target.id });
  touch();
  return true;
}

/* Account */

export async function deleteAccount(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!isSupabaseConfigured()) return mockDeleteAccount(formData);
  const viewer = await getViewer();
  if (!viewer) return { error: "Your session ended." };
  const typed = String(formData.get("handle") ?? "").trim().replace(/^@/, "");
  if (typed !== viewer.handle) return { error: "The handle does not match." };

  const supabase = await serverClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: "Could not delete the account. Try again." };
  await supabase.auth.signOut();
  touch();
  redirect("/welcome");
}
