import { read } from "./store";
import type { Critique, Db, Lens, Medium, Privacy, Profile, Project } from "./types";

export interface Author {
  handle: string;
  name: string;
  role: string;
  city?: string;
}

export interface FeedCard {
  id: string;
  author: Author;
  project: { slug: string; title: string; privacy: Privacy };
  caption: string;
  images: { src: string; medium: Medium; caption?: string; zoomable: boolean }[];
  createdAt: string;
  likeCount: number;
  saveCount: number;
  critiqueCount: number;
  liked: boolean;
  saved: boolean;
}

export interface ProjectView extends Project {
  owner: Author;
  updateCount: number;
  cover?: string;
}

export interface ProfileView {
  profile: Profile;
  projects: ProjectView[];
  updates: FeedCard[];
  followers: number;
  following: number;
  isFollowing: boolean;
  isSelf: boolean;
}

function isBlocked(db: Db, a: string, b: string): boolean {
  return db.blocks.includes(`${a}:${b}`) || db.blocks.includes(`${b}:${a}`);
}

function authorOf(db: Db, handle: string): Author {
  const p = db.profiles.find((row) => row.handle === handle);
  return {
    handle,
    name: p?.name ?? handle,
    role: p?.role ?? "",
    city: p?.city,
  };
}

function projectOf(db: Db, id: string): Project | undefined {
  return db.projects.find((p) => p.id === id);
}

function toCard(db: Db, updateId: string, viewer?: string): FeedCard | null {
  const update = db.updates.find((u) => u.id === updateId);
  if (!update) return null;
  const project = projectOf(db, update.projectId);
  if (!project) return null;
  const visible =
    project.privacy === "public" || Boolean(viewer);
  if (!visible) return null;
  if (viewer && viewer !== project.ownerHandle && isBlocked(db, viewer, project.ownerHandle)) {
    return null;
  }
  return {
    id: update.id,
    author: authorOf(db, update.authorHandle),
    project: { slug: project.slug, title: project.title, privacy: project.privacy },
    caption: update.caption,
    images: update.images,
    createdAt: update.createdAt,
    likeCount: db.likes.filter((key) => key.endsWith(`:${update.id}`)).length,
    saveCount: db.saves.filter((key) => key.endsWith(`:${update.id}`)).length,
    critiqueCount: db.critiques.filter((c) => c.updateId === update.id).length,
    liked: Boolean(viewer && db.likes.includes(`${viewer}:${update.id}`)),
    saved: Boolean(viewer && db.saves.includes(`${viewer}:${update.id}`)),
  };
}

function allCards(db: Db, viewer?: string): FeedCard[] {
  return db.updates
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => toCard(db, u.id, viewer))
    .filter((c): c is FeedCard => Boolean(c));
}

export async function getFeed(
  viewer?: string,
  tab: "explore" | "following" = "explore",
): Promise<{ cards: FeedCard[]; needsCritique: FeedCard[]; following: string[] }> {
  return read((db) => {
    let cards = allCards(db, viewer);
    if (tab === "following" && viewer) {
      const followed = db.follows
        .filter((pair) => pair.startsWith(`${viewer}:`))
        .map((pair) => pair.split(":")[1]);
      cards = cards.filter((card) => followed.includes(card.author.handle));
    }
    const needsCritique = allCards(db, viewer)
      .filter((card) => card.critiqueCount === 0)
      .slice(0, 5);
    return { cards, needsCritique, following: [] };
  });
}

export async function getDirectory(filters: {
  q?: string;
  role?: string;
  city?: string;
  affiliation?: string;
  openToWork?: boolean;
}): Promise<Profile[]> {
  return read((db) =>
    db.profiles
      .filter((p) => p.onboardedAt)
      .filter((p) => {
        if (filters.q) {
          const q = filters.q.toLowerCase();
          if (
            !p.name.toLowerCase().includes(q) &&
            !p.handle.toLowerCase().includes(q) &&
            !(p.affiliation ?? "").toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        if (filters.role && p.role !== filters.role) return false;
        if (filters.city && p.city !== filters.city) return false;
        if (filters.openToWork && !p.openToWork) return false;
        if (filters.affiliation && p.affiliation !== filters.affiliation) return false;
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name)),
  );
}

export async function getDirectoryOptions(): Promise<{
  roles: string[];
  cities: string[];
  affiliations: string[];
}> {
  return read((db) => {
    const people = db.profiles.filter((p) => p.onboardedAt);
    const unique = (values: (string | undefined)[]) =>
      Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort();
    return {
      roles: unique(people.map((p) => p.role)),
      cities: unique(people.map((p) => p.city)),
      affiliations: unique(people.map((p) => p.affiliation)),
    };
  });
}

export async function getProfile(
  handle: string,
  viewer?: string,
): Promise<ProfileView | null> {
  return read((db) => {
    const profile = db.profiles.find((p) => p.handle === handle);
    if (!profile || !profile.onboardedAt) return null;
    if (viewer && viewer !== handle && isBlocked(db, viewer, handle)) return null;

    const projects = db.projects
      .filter((p) => p.ownerHandle === handle)
      .filter((p) => p.privacy === "public" || Boolean(viewer))
      .sort((a, b) => {
        if (a.pinned && b.pinned) return a.pinned - b.pinned;
        if (a.pinned) return -1;
        if (b.pinned) return 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      })
      .map((p) => ({
        ...p,
        owner: authorOf(db, handle),
        updateCount: db.updates.filter((u) => u.projectId === p.id).length,
        cover: p.cover ?? db.updates.find((u) => u.projectId === p.id)?.images[0]?.src,
      }));

    const updates = db.updates
      .filter((u) => u.authorHandle === handle)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((u) => toCard(db, u.id, viewer))
      .filter((c): c is FeedCard => Boolean(c));

    return {
      profile,
      projects,
      updates,
      followers: db.follows.filter((pair) => pair.endsWith(`:${handle}`)).length,
      following: db.follows.filter((pair) => pair.startsWith(`${handle}:`)).length,
      isFollowing: Boolean(viewer && db.follows.includes(`${viewer}:${handle}`)),
      isSelf: viewer === handle,
    };
  });
}

export async function getProjectBySlug(
  ownerHandle: string,
  slug: string,
  viewer?: string,
): Promise<{
  project: Project;
  owner: Profile;
  cards: FeedCard[];
  canView: boolean;
} | null> {
  return read((db) => {
    const project = db.projects.find(
      (p) => p.ownerHandle === ownerHandle && p.slug === slug,
    );
    if (!project) return null;
    const owner = db.profiles.find((p) => p.handle === ownerHandle);
    if (!owner) return null;
    const canView = project.privacy === "public" || Boolean(viewer);
    const blocked = Boolean(viewer && viewer !== ownerHandle && isBlocked(db, viewer, ownerHandle));
    if (!canView || blocked) return null;
    const cards = db.updates
      .filter((u) => u.projectId === project.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((u) => toCard(db, u.id, viewer))
      .filter((c): c is FeedCard => Boolean(c));
    const cover =
      project.cover ?? cards[0]?.images[0]?.src;
    return { project: { ...project, cover }, owner, cards, canView };
  });
}

export interface CritiqueView extends Critique {
  author: Author;
}

export async function getCritiques(
  updateId: string,
  viewer?: string,
): Promise<CritiqueView[]> {
  return read((db) => {
    const update = db.updates.find((u) => u.id === updateId);
    if (!update) return [];
    const project = projectOf(db, update.projectId);
    if (!project) return [];
    return db.critiques
      .filter((c) => c.updateId === updateId)
      // Hide blocked authors. A signed-in viewer still sees their own critiques.
      .filter((c) => !viewer || !isBlocked(db, viewer, c.authorHandle))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((c) => ({ ...c, author: authorOf(db, c.authorHandle) }));
  });
}

export async function getLensList(): Promise<Lens[]> {
  return ["Concept", "Spatial flow", "Massing", "Climate and site", "Tectonics", "Praise"];
}

export async function getSaved(viewer: string): Promise<FeedCard[]> {
  return read((db) => {
    const ids = db.saves
      .filter((pair) => pair.startsWith(`${viewer}:`))
      .map((pair) => pair.split(":")[1]);
    return allCards(db, viewer).filter((card) => ids.includes(card.id));
  });
}

export async function getOwnerProjects(handle: string): Promise<ProjectView[]> {
  return read((db) =>
    db.projects
      .filter((p) => p.ownerHandle === handle)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((p) => ({
        ...p,
        owner: authorOf(db, handle),
        updateCount: db.updates.filter((u) => u.projectId === p.id).length,
        cover: p.cover ?? db.updates.find((u) => u.projectId === p.id)?.images[0]?.src,
      })),
  );
}

export async function getSuggestedProfiles(
  viewer: string | undefined,
  limit = 3,
): Promise<Profile[]> {
  return read((db) =>
    db.profiles
      .filter((p) => p.onboardedAt && p.handle !== viewer)
      .sort((a, b) => {
        const aFollowed = viewer && db.follows.includes(`${viewer}:${a.handle}`);
        const bFollowed = viewer && db.follows.includes(`${viewer}:${b.handle}`);
        return Number(aFollowed) - Number(bFollowed);
      })
      .slice(0, limit),
  );
}

export async function getBlockedProfiles(handle: string): Promise<Profile[]> {
  return read((db) =>
    db.blocks
      .filter((pair) => pair.startsWith(`${handle}:`))
      .map((pair) => db.profiles.find((p) => p.handle === pair.split(":")[1]))
      .filter((p): p is Profile => Boolean(p)),
  );
}

export async function getSavedIds(viewer?: string): Promise<string[]> {
  if (!viewer) return [];
  return read((db) =>
    db.saves
      .filter((pair) => pair.startsWith(`${viewer}:`))
      .map((pair) => pair.split(":")[1]),
  );
}

export async function getStats(): Promise<{
  profiles: number;
  projects: number;
  updates: number;
  critiques: number;
  cities: number;
}> {
  return read((db) => ({
    profiles: db.profiles.filter((p) => p.onboardedAt).length,
    projects: db.projects.length,
    updates: db.updates.length,
    critiques: db.critiques.length,
    cities: new Set(db.profiles.map((p) => p.city).filter(Boolean)).size,
  }));
}
