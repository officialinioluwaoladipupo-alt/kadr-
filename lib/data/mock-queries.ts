import { mediaUrl } from "../media/keys";
import { getMockStore, type MockUpdate } from "./mock-store";
import type { Author, CritiqueView, FeedCard, ProfileView, ProjectView } from "./queries";
import type { Privacy, Profile, Project } from "./types";

const FEED_PAGE = 12;

function toAuthor(profile: Profile): Author {
  return {
    handle: profile.handle,
    name: profile.name,
    role: profile.role,
    city: profile.city,
  };
}

function blockedSet(viewer?: Profile): Set<string> {
  if (!viewer) return new Set();
  const store = getMockStore();
  const ids = new Set<string>();
  for (const b of store.blocks) {
    if (b.blockerId === viewer.id) ids.add(b.blockedId);
    if (b.blockedId === viewer.id) ids.add(b.blockerId);
  }
  return ids;
}

function toFeedCard(update: MockUpdate, viewer?: Profile): FeedCard | null {
  const store = getMockStore();
  const project = store.projects.find((p) => p.id === update.projectId);
  if (!project) return null;
  if (project.privacy === "profile_only" && !viewer) return null;
  const authorProfile = store.profiles.find((p) => p.id === update.authorId);
  if (!authorProfile) return null;

  const likeCount = store.likes.filter((l) => l.updateId === update.id).length;
  const saveCount = store.saves.filter((s) => s.updateId === update.id).length;
  const critiqueCount = store.critiques.filter((c) => c.updateId === update.id).length;

  return {
    id: update.id,
    author: toAuthor(authorProfile),
    project: {
      slug: project.slug,
      title: project.title,
      privacy: project.privacy,
    },
    caption: update.caption,
    images: update.images
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((img) => ({
        src: mediaUrl(img.keyStandard),
        zoomSrc: img.keyZoom ? mediaUrl(img.keyZoom) : mediaUrl(img.keyStandard),
        medium: img.medium,
        caption: img.caption,
        zoomable: Boolean(img.keyZoom),
      })),
    createdAt: update.createdAt,
    likeCount,
    saveCount,
    critiqueCount,
    liked: viewer
      ? store.likes.some((l) => l.userId === viewer.id && l.updateId === update.id)
      : false,
    saved: viewer
      ? store.saves.some((s) => s.userId === viewer.id && s.updateId === update.id)
      : false,
  };
}

export function mockGetFeed(
  viewer?: Profile,
  tab: "explore" | "following" = "explore",
  page = 0,
): {
  cards: FeedCard[];
  needsCritique: FeedCard[];
  following: string[];
  hasMore: boolean;
} {
  const store = getMockStore();
  const blocked = blockedSet(viewer);
  const followed = viewer
    ? store.follows
        .filter((f) => f.followerId === viewer.id)
        .map((f) => f.followeeId)
    : [];

  const allCards = store.updates
    .filter((u) => !u.deletedAt && !blocked.has(u.authorId))
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => toFeedCard(u, viewer))
    .filter((c): c is FeedCard => Boolean(c));

  const filtered =
    tab === "following" && viewer
      ? allCards.filter((c) => {
          const author = store.profiles.find((p) => p.handle === c.author.handle);
          return author ? followed.includes(author.id) : false;
        })
      : tab === "following"
        ? []
        : allCards;

  const from = Math.max(0, page) * FEED_PAGE;
  const cards = filtered.slice(from, from + FEED_PAGE);
  const needsCritique =
    from === 0 ? allCards.filter((c) => c.critiqueCount === 0).slice(0, 5) : [];

  return {
    cards,
    needsCritique,
    following: followed,
    hasMore: cards.length === FEED_PAGE && filtered.length > from + FEED_PAGE,
  };
}

export function mockGetDirectory(filters: {
  q?: string;
  role?: string;
  city?: string;
  affiliation?: string;
  openToWork?: boolean;
}): Profile[] {
  const q = filters.q?.trim().toLowerCase();
  return getMockStore()
    .profiles.filter((p) => {
      if (!p.onboardedAt) return false;
      if (q) {
        const hay = `${p.name} ${p.handle} ${p.affiliation ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.role && p.role.toLowerCase() !== filters.role.toLowerCase()) {
        return false;
      }
      if (filters.city && p.city !== filters.city) return false;
      if (filters.affiliation && p.affiliation !== filters.affiliation) return false;
      if (filters.openToWork && !p.openToWork) return false;
      return true;
    })
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function mockGetDirectoryOptions(): {
  roles: string[];
  cities: string[];
  affiliations: string[];
} {
  const onboarded = getMockStore().profiles.filter((p) => Boolean(p.onboardedAt));
  const unique = (vals: (string | undefined)[]) =>
    Array.from(new Set(vals.filter((v): v is string => Boolean(v)))).sort();
  return {
    roles: unique(onboarded.map((p) => p.role)),
    cities: unique(onboarded.map((p) => p.city)),
    affiliations: unique(onboarded.map((p) => p.affiliation)),
  };
}

export function mockGetProfile(
  handle: string,
  viewer?: Profile,
): ProfileView | null {
  const store = getMockStore();
  const profile = store.profiles.find(
    (p) => p.handle === handle.toLowerCase() && Boolean(p.onboardedAt),
  );
  if (!profile) return null;
  if (blockedSet(viewer).has(profile.id)) return null;

  const owner = toAuthor(profile);
  const updates = store.updates
    .filter((u) => !u.deletedAt && u.authorId === profile.id)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => toFeedCard(u, viewer))
    .filter((c): c is FeedCard => Boolean(c));

  const projects: ProjectView[] = store.projects
    .filter(
      (p) =>
        p.ownerId === profile.id &&
        (p.privacy === "public" || Boolean(viewer)),
    )
    .map((p) => {
      const projUpdates = store.updates
        .filter((u) => !u.deletedAt && u.projectId === p.id)
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const coverKey = projUpdates[0]?.images[0]?.keyStandard;
      return {
        id: p.id,
        ownerHandle: profile.handle,
        slug: p.slug,
        title: p.title,
        summary: p.summary,
        privacy: p.privacy,
        pinned: p.pinnedRank,
        cover: coverKey ? mediaUrl(coverKey) : undefined,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        owner,
        updateCount: projUpdates.length,
      };
    })
    .sort((a, b) => {
      if (a.pinned && b.pinned) return a.pinned - b.pinned;
      if (a.pinned) return -1;
      if (b.pinned) return 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });

  const followers = store.follows.filter((f) => f.followeeId === profile.id).length;
  const following = store.follows.filter((f) => f.followerId === profile.id).length;
  const isFollowing = viewer
    ? store.follows.some(
        (f) => f.followerId === viewer.id && f.followeeId === profile.id,
      )
    : false;

  return {
    profile: { ...profile, contact: viewer ? profile.contact : undefined },
    projects,
    updates,
    followers,
    following,
    isFollowing,
    isSelf: viewer?.handle === profile.handle,
  };
}

export function mockGetProjectBySlug(
  ownerHandle: string,
  slug: string,
  viewer?: Profile,
): {
  project: Project;
  owner: Profile;
  cards: FeedCard[];
  canView: boolean;
} | null {
  const store = getMockStore();
  const owner = store.profiles.find((p) => p.handle === ownerHandle.toLowerCase());
  if (!owner) return null;
  if (blockedSet(viewer).has(owner.id)) return null;

  const proj = store.projects.find(
    (p) => p.ownerId === owner.id && p.slug === slug,
  );
  if (!proj) return null;
  if (proj.privacy === "profile_only" && !viewer) return null;

  const cards = store.updates
    .filter((u) => !u.deletedAt && u.projectId === proj.id)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => toFeedCard(u, viewer))
    .filter((c): c is FeedCard => Boolean(c));

  return {
    project: {
      id: proj.id,
      ownerHandle: owner.handle,
      slug: proj.slug,
      title: proj.title,
      summary: proj.summary,
      privacy: proj.privacy as Privacy,
      pinned: proj.pinnedRank,
      cover: cards[0]?.images[0]?.src,
      createdAt: proj.createdAt,
      updatedAt: proj.updatedAt,
    },
    owner,
    cards,
    canView: true,
  };
}

export function mockGetCritiques(updateId: string): CritiqueView[] {
  const store = getMockStore();
  const result: CritiqueView[] = [];
  for (const c of store.critiques
    .filter((item) => item.updateId === updateId)
    .slice()
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
    const author = store.profiles.find((p) => p.id === c.authorId);
    if (!author) continue;
    result.push({
      id: c.id,
      updateId: c.updateId,
      authorHandle: author.handle,
      body: c.body,
      lens: c.lens,
      parentId: c.parentId,
      createdAt: c.createdAt,
      author: toAuthor(author),
    });
  }
  return result;
}

export function mockGetSaved(viewer: Profile): FeedCard[] {
  const store = getMockStore();
  const savedIds = new Set(
    store.saves.filter((s) => s.userId === viewer.id).map((s) => s.updateId),
  );
  return store.updates
    .filter((u) => !u.deletedAt && savedIds.has(u.id))
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((u) => toFeedCard(u, viewer))
    .filter((c): c is FeedCard => Boolean(c))
    .map((c) => ({ ...c, saved: true }));
}

export function mockGetOwnerProjects(handle: string): ProjectView[] {
  const store = getMockStore();
  const owner = store.profiles.find((p) => p.handle === handle.toLowerCase());
  if (!owner) return [];
  const author = toAuthor(owner);
  return store.projects
    .filter((p) => p.ownerId === owner.id)
    .map((p) => {
      const projUpdates = store.updates
        .filter((u) => !u.deletedAt && u.projectId === p.id)
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const coverKey = projUpdates[0]?.images[0]?.keyStandard;
      return {
        id: p.id,
        ownerHandle: owner.handle,
        slug: p.slug,
        title: p.title,
        summary: p.summary,
        privacy: p.privacy,
        pinned: p.pinnedRank,
        cover: coverKey ? mediaUrl(coverKey) : undefined,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        owner: author,
        updateCount: projUpdates.length,
      };
    });
}

export function mockGetFollowingIds(viewer: Profile): string[] {
  return getMockStore()
    .follows.filter((f) => f.followerId === viewer.id)
    .map((f) => f.followeeId);
}

export function mockGetOwnUpdateCount(viewer: Profile): number {
  return getMockStore().updates.filter(
    (u) => !u.deletedAt && u.authorId === viewer.id,
  ).length;
}

export function mockGetSuggestedProfiles(
  viewer: Profile | undefined,
  limit = 3,
): Profile[] {
  return getMockStore()
    .profiles.filter(
      (p) => Boolean(p.onboardedAt) && (!viewer || p.id !== viewer.id),
    )
    .slice(0, limit);
}

export function mockGetBlockedProfiles(viewer: Profile): Profile[] {
  const store = getMockStore();
  const ids = new Set(
    store.blocks.filter((b) => b.blockerId === viewer.id).map((b) => b.blockedId),
  );
  return store.profiles.filter((p) => ids.has(p.id));
}

export function mockGetSavedIds(viewer?: Profile): string[] {
  if (!viewer) return [];
  return getMockStore()
    .saves.filter((s) => s.userId === viewer.id)
    .map((s) => s.updateId);
}

export function mockGetStats() {
  const store = getMockStore();
  const cities = new Set(
    store.profiles
      .filter((p) => Boolean(p.onboardedAt))
      .map((p) => p.city)
      .filter(Boolean),
  ).size;
  return {
    profiles: store.profiles.length,
    projects: store.projects.length,
    updates: store.updates.filter((u) => !u.deletedAt).length,
    critiques: store.critiques.length,
    cities,
  };
}
