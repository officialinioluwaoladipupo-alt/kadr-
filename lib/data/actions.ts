"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { read, write } from "./store";
import { getViewer, SESSION_COOKIE } from "./session";
import type { Db, Lens, Medium, PostImage, Privacy, Profile, Role } from "./types";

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

export interface FormState {
  error?: string;
  message?: string;
}

function touch() {
  revalidatePath("/", "layout");
}

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function renameHandle(db: Db, from: string, to: string) {
  if (from === to) return;
  for (const p of db.profiles) if (p.handle === to) return;
  const profile = db.profiles.find((p) => p.handle === from);
  if (profile) profile.handle = to;
  for (const p of db.projects) if (p.ownerHandle === from) p.ownerHandle = to;
  for (const u of db.updates) if (u.authorHandle === from) u.authorHandle = to;
  for (const c of db.critiques) if (c.authorHandle === from) c.authorHandle = to;
  db.likes = db.likes.map((k) =>
    k.startsWith(`${from}:`) ? `${to}:${k.split(":")[1]}` : k.split(":")[0] === from ? `${k.split(":")[0]}:${to}` : k,
  );
  db.saves = db.saves.map((k) =>
    k.startsWith(`${from}:`) ? `${to}:${k.split(":")[1]}` : k,
  );
  db.follows = db.follows.map((k) =>
    k.startsWith(`${from}:`)
      ? `${to}:${k.split(":")[1]}`
      : k.endsWith(`:${from}`)
        ? `${k.split(":")[0]}:${to}`
        : k,
  );
  db.blocks = db.blocks.map((k) =>
    k.startsWith(`${from}:`)
      ? `${to}:${k.split(":")[1]}`
      : k.endsWith(`:${from}`)
        ? `${k.split(":")[0]}:${to}`
        : k,
  );
}

/* Auth */

export async function signInDemo() {
  // Onboarding renames the demo Profile. Make a fresh one when it is gone.
  await write((db) => {
    if (db.profiles.some((p) => p.handle === "you")) return;
    db.profiles.push({
      id: uid("pf"),
      handle: "you",
      name: "You",
      role: "Student",
      openToWork: false,
      workTags: [],
      onboardedAt: null,
      joinedAt: new Date().toISOString(),
    });
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, "you", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  const viewer = await getViewer();
  redirect(viewer?.onboardedAt ? "/" : "/onboarding");
}

export async function signOut() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/welcome");
}

/* Onboarding */

export async function completeOnboarding(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Your session ended. Sign in again." };

  const name = String(formData.get("name") ?? "").trim();
  const handle = String(formData.get("handle") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "Student") as Role;
  const affiliation = String(formData.get("affiliation") ?? "").trim() || undefined;
  const city = String(formData.get("city") ?? "").trim() || undefined;
  const contact = String(formData.get("contact") ?? "").trim() || undefined;
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 280) || undefined;
  const openToWork = formData.get("openToWork") === "on";
  const workTags = formData.getAll("workTags").map(String);
  const age18 = formData.get("age18") === "on";
  const terms = formData.get("terms") === "on";

  if (!name || name.length > 60) return { error: "Add your name. Use 60 letters or less." };
  if (!HANDLE_RE.test(handle))
    return { error: "Handles use 3–20 lowercase letters, numbers or underscore." };
  if (RESERVED.includes(handle)) return { error: "That handle is reserved. Try another." };
  const taken = await read((db) =>
    db.profiles.some((p) => p.handle === handle && p.id !== viewer.id),
  );
  if (taken) return { error: "That handle is taken. Try one of these: studio_ada, ada_works." };
  if (!age18) return { error: "Kadr is 18+ only. Confirm your age to continue." };
  if (!terms) return { error: "Agree to the Terms and the Privacy Policy to continue." };

  await write((db) => {
    const profile = db.profiles.find((p) => p.id === viewer.id);
    if (!profile) return;
    renameHandle(db, profile.handle, handle);
    profile.handle = handle;
    profile.name = name;
    profile.role = role;
    profile.affiliation = affiliation;
    profile.city = city;
    profile.contact = contact;
    profile.bio = bio;
    profile.openToWork = openToWork;
    profile.workTags = openToWork ? workTags : [];
    profile.onboardedAt = new Date().toISOString();
  });
  // The cookie holds the handle, so it must follow the rename.
  const store = await cookies();
  store.set(SESSION_COOKIE, handle, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  touch();
  redirect(`/u/${handle}`);
}

/* Profile */

export async function updateProfile(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Your session ended. Sign in again." };

  const name = String(formData.get("name") ?? "").trim();
  const handle = String(formData.get("handle") ?? "").trim().toLowerCase();
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 280) || undefined;
  const affiliation = String(formData.get("affiliation") ?? "").trim() || undefined;
  const city = String(formData.get("city") ?? "").trim() || undefined;
  const contact = String(formData.get("contact") ?? "").trim() || undefined;
  const role = String(formData.get("role") ?? viewer.role) as Role;
  const openToWork = formData.get("openToWork") === "on";
  const workTags = formData.getAll("workTags").map(String);

  if (!name) return { error: "Add your name." };
  if (!HANDLE_RE.test(handle)) return { error: "That handle is not valid." };
  if (RESERVED.includes(handle)) return { error: "That handle is reserved." };

  const result = await write((db) => {
    const taken = db.profiles.some((p) => p.handle === handle && p.id !== viewer.id);
    if (taken) return { error: "That handle is taken." };
    renameHandle(db, viewer.handle, handle);
    const profile = db.profiles.find((p) => p.id === viewer.id);
    if (!profile) return { error: "Profile not found." };
    profile.handle = handle;
    profile.name = name;
    profile.bio = bio;
    profile.affiliation = affiliation;
    profile.city = city;
    profile.contact = contact;
    profile.role = role;
    profile.openToWork = openToWork;
    profile.workTags = openToWork ? workTags : [];
    return { message: "Profile saved." };
  });
  if (!("error" in result) && handle !== viewer.handle) {
    const store = await cookies();
    store.set(SESSION_COOKIE, handle, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  touch();
  return result;
}

export async function toggleFollow(handle: string): Promise<boolean> {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const following = await write((db) => {
    if (handle === viewer.handle) return false;
    const key = `${viewer.handle}:${handle}`;
    const index = db.follows.indexOf(key);
    if (index >= 0) {
      db.follows.splice(index, 1);
      return false;
    }
    db.follows.push(key);
    return true;
  });
  touch();
  return following;
}

/* Social actions on Updates */

export async function toggleLike(updateId: string, next: boolean) {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  await write((db) => {
    const key = `${viewer.handle}:${updateId}`;
    const index = db.likes.indexOf(key);
    if (next && index < 0) db.likes.push(key);
    if (!next && index >= 0) db.likes.splice(index, 1);
  });
  touch();
}

export async function toggleSave(updateId: string, next: boolean) {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  await write((db) => {
    const key = `${viewer.handle}:${updateId}`;
    const index = db.saves.indexOf(key);
    if (next && index < 0) db.saves.push(key);
    if (!next && index >= 0) db.saves.splice(index, 1);
  });
  touch();
}

export async function addCritique(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Sign in to critique." };
  if (!viewer.onboardedAt) return { error: "Finish your Profile first." };

  const updateId = String(formData.get("updateId") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const lens = String(formData.get("lens") ?? "") as Lens | "";
  const parentId = String(formData.get("parentId") ?? "") || null;

  if (!body) return { error: "Write the critique first." };
  if (body.length > 2000) return { error: "Keep the critique under 2000 characters." };

  const ok = await write((db) => {
    if (!db.updates.some((u) => u.id === updateId)) return false;
    db.critiques.push({
      id: uid("c"),
      updateId,
      authorHandle: viewer.handle,
      body,
      lens: lens || undefined,
      parentId,
      createdAt: new Date().toISOString(),
    });
    return true;
  });
  if (!ok) return { error: "That Update is not available." };
  touch();
  return { message: "Critique posted." };
}

/* Composer */

export interface PublishInput {
  projectId?: string;
  newProject?: { title: string; privacy: Privacy; summary?: string };
  caption: string;
  images: { src: string; medium: Medium; caption?: string; zoomable: boolean }[];
}

export async function publishUpdate(
  input: PublishInput,
): Promise<{ error?: string; handle?: string; slug?: string }> {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  if (!viewer.onboardedAt) return { error: "Finish your Profile first." };

  const images = input.images.slice(0, 8);
  if (!images.length) return { error: "Add one image." };
  if (images.filter((i) => i.zoomable).length > 2)
    return { error: "Mark two images as zoomable at most." };
  if (input.caption.length > 600) return { error: "Caption is over 600 characters." };

  const bytes = images.reduce((sum, image) => sum + image.src.length, 0);
  if (bytes > 26_000_000) return { error: "This Update is too large. Use smaller images." };

  const slug = await write((db) => {
    let project = input.projectId
      ? db.projects.find((p) => p.id === input.projectId)
      : undefined;

    if (!project && input.newProject) {
      const base = input.newProject.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 60) || "project";
      let candidate = base;
      let n = 2;
      while (db.projects.some((p) => p.ownerHandle === viewer.handle && p.slug === candidate)) {
        candidate = `${base}-${n++}`;
      }
      project = {
        id: uid("pr"),
        ownerHandle: viewer.handle,
        slug: candidate,
        title: input.newProject.title.slice(0, 80),
        summary: input.newProject.summary?.slice(0, 200),
        privacy: input.newProject.privacy,
        pinned: null,
        cover: images[0]?.src,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.projects.push(project);
    }

    if (!project) return "";
    if (project.ownerHandle !== viewer.handle) return "";

    const postImages: PostImage[] = images.map((image) => ({
      src: image.src,
      medium: image.medium,
      caption: image.caption?.slice(0, 140),
      zoomable: image.zoomable,
    }));

    db.updates.push({
      id: uid("u"),
      projectId: project.id,
      authorHandle: viewer.handle,
      caption: input.caption,
      images: postImages,
      createdAt: new Date().toISOString(),
    });
    project.updatedAt = new Date().toISOString();
    if (!project.cover) project.cover = postImages[0].src;
    return project.slug;
  });

  if (!slug) return { error: "That Project is not yours." };
  touch();
  return { handle: viewer.handle, slug };
}

/* Safety */

export async function reportTarget(formData: FormData): Promise<void> {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const targetType = String(formData.get("targetType") ?? "profile") as
    | "profile"
    | "update"
    | "critique";
  const targetId = String(formData.get("targetId") ?? "");
  const reason = String(formData.get("reason") ?? "Other");
  const note = String(formData.get("note") ?? "").slice(0, 500) || undefined;
  if (!targetId) return;
  await write((db) => {
    db.reports.push({
      id: uid("r"),
      reporterHandle: viewer.handle,
      targetType,
      targetId,
      reason,
      note,
      createdAt: new Date().toISOString(),
    });
  });
  touch();
}

export async function toggleBlock(handle: string): Promise<boolean> {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  if (handle === viewer.handle) return false;
  const blocked = await write((db) => {
    const key = `${viewer.handle}:${handle}`;
    const index = db.blocks.indexOf(key);
    if (index >= 0) {
      db.blocks.splice(index, 1);
      return false;
    }
    db.blocks.push(key);
    return true;
  });
  touch();
  return blocked;
}

/* Account */

export async function deleteAccount(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Your session ended." };
  const typed = String(formData.get("handle") ?? "").trim().replace(/^@/, "");
  if (typed !== viewer.handle) return { error: "The handle does not match." };

  await write((db) => {
    const projectIds = db.projects
      .filter((p) => p.ownerHandle === viewer.handle)
      .map((p) => p.id);
    const updateIds = db.updates
      .filter((u) => projectIds.includes(u.projectId))
      .map((u) => u.id);
    db.profiles = db.profiles.filter((p) => p.handle !== viewer.handle);
    db.projects = db.projects.filter((p) => p.ownerHandle !== viewer.handle);
    db.updates = db.updates.filter((u) => !projectIds.includes(u.projectId));
    db.critiques = db.critiques.filter(
      (c) => c.authorHandle !== viewer.handle && !updateIds.includes(c.updateId),
    );
    db.likes = db.likes.filter((k) => !k.startsWith(`${viewer.handle}:`));
    db.saves = db.saves.filter((k) => !k.startsWith(`${viewer.handle}:`));
    db.follows = db.follows.filter(
      (k) => !k.startsWith(`${viewer.handle}:`) && !k.endsWith(`:${viewer.handle}`),
    );
    db.blocks = db.blocks.filter(
      (k) => !k.startsWith(`${viewer.handle}:`) && !k.endsWith(`:${viewer.handle}`),
    );
  });
  touch();
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/welcome");
}

/* Dev helper: reset the demo data */

export async function resetDemo(): Promise<Profile | null> {
  return null;
}
