import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_COOKIE } from "@/lib/supabase/config";
import { parseContact } from "../contact";
import { QUOTA_BYTES } from "../quota";
import { isMediaKey } from "../media/keys";
import { measureUploads } from "../media/stores";
import type { FormState, PublishInput } from "./actions";
import { DEMO_ACCOUNTS, getMockStore } from "./mock-store";
import { getViewer } from "./session";
import { isReadOnly } from "./settings";
import { getUsageBytes } from "./usage";
import type { Lens, Role } from "./types";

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

function touch() {
  revalidatePath("/", "layout");
}

function altHandles(handle: string) {
  const base = handle.replace(/[^a-z0-9_]/g, "").slice(0, 14) || "studio";
  return [`${base}_studio`, `${base}_ng`, `${base}_design`];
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

export async function mockSignInWithGoogle(formData?: FormData): Promise<never> {
  const back = String(formData?.get("next") ?? "").trim();
  const next = back.startsWith("/") && !back.startsWith("//") ? back : "/";
  const store = await cookies();
  store.set(DEMO_COOKIE, "11111111-1111-4111-8111-111111111111", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
  });
  touch();
  redirect(next);
}

export function mockCheckHandle(raw: string) {
  const handle = raw.trim().toLowerCase();
  if (!HANDLE_RE.test(handle))
    return { valid: false, available: false, suggestions: [] };
  if (RESERVED.includes(handle))
    return { valid: true, available: false, suggestions: altHandles(handle) };
  const taken = getMockStore().profiles.some((p) => p.handle === handle);
  return {
    valid: true,
    available: !taken,
    suggestions: taken ? altHandles(handle) : [],
  };
}

export async function mockSignInWithPassword(formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Add your email and password." };
  const userId = DEMO_ACCOUNTS[email];
  if (!userId || password !== "kadr-demo-2026") {
    return { error: "Email or password is wrong." };
  }
  const store = await cookies();
  store.set(DEMO_COOKIE, userId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
  });
  const viewer = await getViewer();
  redirect(viewer?.onboardedAt ? "/" : "/onboarding");
}

export async function mockSignOut(): Promise<never> {
  const store = await cookies();
  store.delete(DEMO_COOKIE);
  redirect("/welcome");
}

export async function mockCompleteOnboarding(formData: FormData): Promise<FormState> {
  const cookieStore = await cookies();
  const userId = cookieStore.get(DEMO_COOKIE)?.value;
  if (!userId) return { error: "Your session ended. Sign in again." };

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
  if (!age18) return { error: "Kadr is 18+ only. Confirm your age to continue." };
  if (!terms) return { error: "Agree to the Terms and the Privacy Policy to continue." };

  const store = getMockStore();
  if (store.profiles.some((p) => p.handle === handle && p.id !== userId)) {
    return { error: "That handle is taken. Try another one." };
  }

  const now = new Date().toISOString();
  const existing = store.profiles.find((p) => p.id === userId);
  if (existing) {
    existing.handle = handle;
    existing.name = name;
    existing.role = role;
    existing.affiliation = affiliation;
    existing.city = city;
    existing.contact = contact;
    existing.bio = bio;
    existing.openToWork = openToWork;
    existing.workTags = openToWork ? workTags : [];
    existing.onboardedAt = now;
  } else {
    store.profiles.push({
      id: userId,
      handle,
      name,
      role,
      affiliation,
      city,
      contact,
      bio,
      openToWork,
      workTags: openToWork ? workTags : [],
      onboardedAt: now,
      joinedAt: now,
    });
  }
  touch();
  redirect("/onboarding/follow");
}

export async function mockUpdateProfile(formData: FormData): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Your session ended. Sign in again." };

  const name = String(formData.get("name") ?? "").trim();
  const handle = String(formData.get("handle") ?? "").trim().toLowerCase();
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 280) || undefined;
  const affiliation = String(formData.get("affiliation") ?? "").trim() || undefined;
  const city = String(formData.get("city") ?? "").trim() || undefined;
  const rawContact = String(formData.get("contact") ?? "").trim();
  const contact = rawContact ? (parseContact(rawContact)?.href ?? undefined) : undefined;
  const role = String(formData.get("role") ?? viewer.role) as Role;
  const openToWork = formData.get("openToWork") === "on";
  const workTags = formData.getAll("workTags").map(String);

  if (!name) return { error: "Add your name." };
  if (rawContact && !contact)
    return { error: "Contact: add a country code to the number, an email or a link." };
  if (!HANDLE_RE.test(handle)) return { error: "That handle is not valid." };
  if (RESERVED.includes(handle)) return { error: "That handle is reserved." };

  const store = getMockStore();
  if (store.profiles.some((p) => p.handle === handle && p.id !== viewer.id)) {
    return { error: "That handle is taken." };
  }
  const target = store.profiles.find((p) => p.id === viewer.id);
  if (!target) return { error: "Could not save. Try again." };

  target.handle = handle;
  target.name = name;
  target.bio = bio;
  target.affiliation = affiliation;
  target.city = city;
  target.contact = contact;
  target.role = role;
  target.openToWork = openToWork;
  target.workTags = openToWork ? workTags : [];

  touch();
  return { message: "Profile saved." };
}

export async function mockToggleFollow(handle: string): Promise<boolean> {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const store = getMockStore();
  const target = store.profiles.find((p) => p.handle === handle.toLowerCase());
  if (!target || target.id === viewer.id) return false;
  const idx = store.follows.findIndex(
    (f) => f.followerId === viewer.id && f.followeeId === target.id,
  );
  if (idx >= 0) {
    store.follows.splice(idx, 1);
    touch();
    return false;
  }
  store.follows.push({ followerId: viewer.id, followeeId: target.id });
  touch();
  return true;
}

export async function mockToggleLike(updateId: string, next: boolean) {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const store = getMockStore();
  const idx = store.likes.findIndex(
    (l) => l.userId === viewer.id && l.updateId === updateId,
  );
  if (next && idx === -1) {
    store.likes.push({ userId: viewer.id, updateId });
  } else if (!next && idx >= 0) {
    store.likes.splice(idx, 1);
  }
  touch();
}

export async function mockToggleSave(updateId: string, next: boolean) {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const store = getMockStore();
  const idx = store.saves.findIndex(
    (s) => s.userId === viewer.id && s.updateId === updateId,
  );
  if (next && idx === -1) {
    store.saves.push({
      userId: viewer.id,
      updateId,
      createdAt: new Date().toISOString(),
    });
  } else if (!next && idx >= 0) {
    store.saves.splice(idx, 1);
  }
  touch();
}

export async function mockAddCritique(formData: FormData): Promise<FormState> {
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

  const store = getMockStore();
  if (!store.updates.some((u) => u.id === updateId && !u.deletedAt)) {
    return { error: "That Update is not available." };
  }
  if (
    parentId &&
    !store.critiques.some((c) => c.id === parentId && c.updateId === updateId)
  ) {
    return { error: "That reply is not available." };
  }
  store.critiques.push({
    id: crypto.randomUUID(),
    updateId,
    authorId: viewer.id,
    body,
    lens: lens || undefined,
    parentId,
    createdAt: new Date().toISOString(),
  });
  touch();
  return { message: "Critique posted." };
}

export async function mockPublishUpdate(
  input: PublishInput,
): Promise<{ error?: string; handle?: string; slug?: string }> {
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
    return {
      error: "This Update passes your 150 MB. Remove an image or delete an old Update.",
    };
  }

  const store = getMockStore();
  let projectId = input.projectId;
  let slug = "";
  const now = new Date().toISOString();

  if (projectId) {
    const project = store.projects.find(
      (p) => p.id === projectId && p.ownerId === viewer.id,
    );
    if (!project) return { error: "That Project is not yours." };
    slug = project.slug;
    project.updatedAt = now;
  } else if (input.newProject) {
    const base = slugify(input.newProject.title);
    const taken = new Set(
      store.projects.filter((p) => p.ownerId === viewer.id).map((p) => p.slug),
    );
    let candidate = base;
    let n = 2;
    while (taken.has(candidate)) candidate = `${base}-${n++}`;
    projectId = crypto.randomUUID();
    slug = candidate;
    store.projects.push({
      id: projectId,
      ownerId: viewer.id,
      slug,
      title: input.newProject.title.slice(0, 80),
      summary: input.newProject.summary?.slice(0, 200),
      privacy: input.newProject.privacy,
      pinnedRank: null,
      createdAt: now,
      updatedAt: now,
    });
  } else {
    return { error: "Pick a Project first." };
  }

  store.updates.unshift({
    id: crypto.randomUUID(),
    projectId,
    authorId: viewer.id,
    caption: input.caption,
    createdAt: now,
    deletedAt: null,
    images: images.map((image, position) => ({
      position,
      keyThumb: image.keyThumb,
      keyStandard: image.keyStandard,
      keyZoom: image.zoomable ? (image.keyZoom ?? null) : null,
      bytes: measured[position]?.bytes ?? 0,
      medium: image.medium,
      caption: image.caption?.slice(0, 140),
      width: measured[position]?.width ?? 1200,
      height: measured[position]?.height ?? 1200,
    })),
  });

  touch();
  return { handle: viewer.handle, slug };
}

export async function mockTogglePin(projectId: string, next: boolean): Promise<boolean> {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const store = getMockStore();
  const project = store.projects.find(
    (p) => p.id === projectId && p.ownerId === viewer.id,
  );
  if (!project) return false;
  if (!next) {
    project.pinnedRank = null;
    touch();
    return false;
  }
  const used = new Set(
    store.projects
      .filter((p) => p.ownerId === viewer.id && p.pinnedRank !== null)
      .map((p) => Number(p.pinnedRank)),
  );
  const free = [1, 2, 3].find((rank) => !used.has(rank));
  if (!free) return false;
  project.pinnedRank = free;
  touch();
  return true;
}

export async function mockReportTarget(formData: FormData): Promise<void> {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const rawType = String(formData.get("targetType") ?? "profile");
  const targetType =
    rawType === "update" || rawType === "critique" ? rawType : "profile";
  const rawId = String(formData.get("targetId") ?? "");
  const reasonLabel = String(formData.get("reason") ?? "Other");
  const note = String(formData.get("note") ?? "").slice(0, 500) || null;
  const store = getMockStore();
  let targetId = rawId;
  if (targetType === "profile") {
    const profile = store.profiles.find((p) => p.handle === rawId.toLowerCase());
    if (!profile) return;
    targetId = profile.id;
  }
  if (!targetId) return;
  store.reports.push({
    id: crypto.randomUUID(),
    reporterId: viewer.id,
    targetType,
    targetId,
    reason: reasonLabel,
    note,
    createdAt: new Date().toISOString(),
  });
  touch();
}

export async function mockToggleBlock(handle: string): Promise<boolean> {
  const viewer = await getViewer();
  if (!viewer) redirect("/welcome");
  const store = getMockStore();
  const target = store.profiles.find((p) => p.handle === handle.toLowerCase());
  if (!target || target.id === viewer.id) return false;
  const idx = store.blocks.findIndex(
    (b) => b.blockerId === viewer.id && b.blockedId === target.id,
  );
  if (idx >= 0) {
    store.blocks = store.blocks.filter(
      (b) =>
        !(
          (b.blockerId === viewer.id && b.blockedId === target.id) ||
          (b.blockerId === target.id && b.blockedId === viewer.id)
        ),
    );
    touch();
    return false;
  }
  store.blocks.push({ blockerId: viewer.id, blockedId: target.id });
  touch();
  return true;
}

export async function mockDeleteAccount(formData: FormData): Promise<FormState> {
  const viewer = await getViewer();
  if (!viewer) return { error: "Your session ended." };
  const typed = String(formData.get("handle") ?? "").trim().replace(/^@/, "");
  if (typed !== viewer.handle) return { error: "The handle does not match." };

  const store = getMockStore();
  store.profiles = store.profiles.filter((p) => p.id !== viewer.id);
  store.projects = store.projects.filter((p) => p.ownerId !== viewer.id);
  store.updates = store.updates.filter((u) => u.authorId !== viewer.id);
  store.critiques = store.critiques.filter((c) => c.authorId !== viewer.id);
  store.follows = store.follows.filter(
    (f) => f.followerId !== viewer.id && f.followeeId !== viewer.id,
  );
  store.likes = store.likes.filter((l) => l.userId !== viewer.id);
  store.saves = store.saves.filter((s) => s.userId !== viewer.id);
  store.blocks = store.blocks.filter(
    (b) => b.blockerId !== viewer.id && b.blockedId !== viewer.id,
  );

  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE);
  touch();
  redirect("/welcome");
}
