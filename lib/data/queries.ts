import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  PROFILE_COLUMNS,
  mediumFromDb,
  profileRowByHandle,
  roleFromDb,
  serverClient,
  toProfile,
  lensFromDb,
  type ProfileRow,
} from "./db";
import {
  mockGetBlockedProfiles,
  mockGetCritiques,
  mockGetDirectory,
  mockGetDirectoryOptions,
  mockGetFeed,
  mockGetFollowingIds,
  mockGetOwnUpdateCount,
  mockGetOwnerProjects,
  mockGetProfile,
  mockGetProjectBySlug,
  mockGetSaved,
  mockGetSavedIds,
  mockGetStats,
  mockGetSuggestedProfiles,
} from "./mock-queries";
import { mediaUrl } from "../media/keys";
import type { Critique, Lens, Medium, Privacy, Profile, Project } from "./types";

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
  images: {
    src: string;
    zoomSrc?: string;
    medium: Medium;
    caption?: string;
    zoomable: boolean;
  }[];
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

interface OwnerRow {
  handle: string;
  display_name: string;
  role: string;
  city: string | null;
}

interface ImageRow {
  position: number;
  key_thumb: string;
  key_standard: string;
  key_zoom: string | null;
  medium: string;
  caption: string | null;
}

interface CardRow {
  id: string;
  caption: string;
  published_at: string;
  like_count: number;
  save_count: number;
  critique_count: number;
  project: {
    slug: string;
    title: string;
    privacy: Privacy;
    owner: OwnerRow | null;
  } | null;
  images: ImageRow[] | null;
}

interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  privacy: Privacy;
  pinned_rank: number | null;
  updated_at: string;
  created_at: string;
  updates?: { published_at: string; images: ImageRow[] | null }[];
}

const CARD_SELECT = `id,caption,published_at,like_count,save_count,critique_count,
  project:projects!inner(slug,title,privacy,owner:profiles!projects_owner_id_fkey(handle,display_name,role,city)),
  images(position,key_thumb,key_standard,key_zoom,medium,caption)`;

function toAuthor(owner: OwnerRow | null): Author | null {
  if (!owner) return null;
  return {
    handle: owner.handle,
    name: owner.display_name,
    role: roleFromDb(owner.role),
    city: owner.city ?? undefined,
  };
}

function toImages(rows: ImageRow[] | null) {
  return (rows ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((image) => ({
      src: mediaUrl(image.key_standard),
      zoomSrc: image.key_zoom
        ? mediaUrl(image.key_zoom)
        : mediaUrl(image.key_standard),
      medium: mediumFromDb(image.medium),
      caption: image.caption ?? undefined,
      zoomable: Boolean(image.key_zoom),
    }));
}

function toCard(row: CardRow): FeedCard | null {
  const author = toAuthor(row.project?.owner ?? null);
  if (!author || !row.project) return null;
  return {
    id: row.id,
    author,
    project: {
      slug: row.project.slug,
      title: row.project.title,
      privacy: row.project.privacy,
    },
    caption: row.caption,
    images: toImages(row.images),
    createdAt: row.published_at,
    likeCount: row.like_count,
    saveCount: row.save_count,
    critiqueCount: row.critique_count,
    liked: false,
    saved: false,
  };
}

/** Mark the cards the viewer liked or saved. */
async function markViewer(cards: FeedCard[], viewerId?: string) {
  if (!viewerId || cards.length === 0) return cards;
  const supabase = await serverClient();
  const ids = cards.map((card) => card.id);
  const [{ data: likes }, { data: saves }] = await Promise.all([
    supabase.from("likes").select("update_id").eq("user_id", viewerId).in("update_id", ids),
    supabase.from("saves").select("update_id").eq("user_id", viewerId).in("update_id", ids),
  ]);
  const liked = new Set((likes ?? []).map((row) => row.update_id as string));
  const saved = new Set((saves ?? []).map((row) => row.update_id as string));
  return cards.map((card) => ({
    ...card,
    liked: liked.has(card.id),
    saved: saved.has(card.id),
  }));
}

async function loadCards(
  query: (supabase: Awaited<ReturnType<typeof serverClient>>) =>
    PromiseLike<{ data: unknown }>,
  viewerId?: string,
): Promise<FeedCard[]> {
  const supabase = await serverClient();
  const { data } = await query(supabase);
  const cards = ((data ?? []) as CardRow[])
    .map(toCard)
    .filter((card): card is FeedCard => Boolean(card));
  return markViewer(cards, viewerId);
}

export const FEED_PAGE = 12;

export async function getFeed(
  viewer?: Profile,
  tab: "explore" | "following" = "explore",
  page = 0,
): Promise<{
  cards: FeedCard[];
  needsCritique: FeedCard[];
  following: string[];
  hasMore: boolean;
}> {
  if (!isSupabaseConfigured()) return mockGetFeed(viewer, tab, page);
  const from = Math.max(0, page) * FEED_PAGE;
  const supabase = await serverClient();
  let followed: string[] = [];
  if (viewer) {
    const { data } = await supabase
      .from("follows")
      .select("followee_id")
      .eq("follower_id", viewer.id);
    followed = (data ?? []).map((row) => row.followee_id as string);
  }

  // The feed and the "needs a critique" strip read in one wait, not two.
  const [cards, needsCritique] = await Promise.all([
    tab === "following" && viewer
      ? followed.length
        ? loadCards(
            (sb) =>
              sb
                .from("updates")
                .select(CARD_SELECT)
                .is("deleted_at", null)
                .in("author_id", followed)
                .order("published_at", { ascending: false })
                .range(from, from + FEED_PAGE - 1),
            viewer.id,
          )
        : Promise.resolve([] as FeedCard[])
      : loadCards(
          (sb) =>
            sb
              .from("updates")
              .select(CARD_SELECT)
              .is("deleted_at", null)
              .order("published_at", { ascending: false })
              .range(from, from + FEED_PAGE - 1),
          viewer?.id,
        ),
    from === 0
      ? loadCards(
          (sb) =>
            sb
              .from("updates")
              .select(CARD_SELECT)
              .is("deleted_at", null)
              .eq("critique_count", 0)
              .order("published_at", { ascending: false })
              .limit(5),
          viewer?.id,
        )
      : Promise.resolve([] as FeedCard[]),
  ]);

  return {
    cards,
    needsCritique,
    following: followed,
    hasMore: cards.length === FEED_PAGE,
  };
}

export async function getDirectory(filters: {
  q?: string;
  role?: string;
  city?: string;
  affiliation?: string;
  openToWork?: boolean;
}): Promise<Profile[]> {
  if (!isSupabaseConfigured()) return mockGetDirectory(filters);
  const supabase = await serverClient();
  let query = supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .not("onboarded_at", "is", null)
    .order("display_name");

  if (filters.q) {
    const q = filters.q.replace(/[,%()]/g, " ").trim();
    query = query.or(
      `display_name.ilike.%${q}%,handle.ilike.%${q}%,affiliation.ilike.%${q}%`,
    );
  }
  if (filters.role) query = query.eq("role", filters.role.toLowerCase());
  if (filters.city) query = query.eq("city", filters.city);
  if (filters.affiliation) query = query.eq("affiliation", filters.affiliation);
  if (filters.openToWork) query = query.eq("open_to_work", true);

  const { data } = await query.limit(200);
  return ((data ?? []) as ProfileRow[]).map(toProfile);
}

export async function getDirectoryOptions(): Promise<{
  roles: string[];
  cities: string[];
  affiliations: string[];
}> {
  if (!isSupabaseConfigured()) return mockGetDirectoryOptions();
  const supabase = await serverClient();
  const { data } = await supabase
    .from("profiles")
    .select("role,city,affiliation")
    .not("onboarded_at", "is", null)
    .limit(500);
  const rows = (data ?? []) as {
    role: string;
    city: string | null;
    affiliation: string | null;
  }[];
  const unique = (values: (string | null)[]) =>
    Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort();
  return {
    roles: unique(rows.map((row) => roleFromDb(row.role))),
    cities: unique(rows.map((row) => row.city)),
    affiliations: unique(rows.map((row) => row.affiliation)),
  };
}

export async function getProfile(
  handle: string,
  viewer?: Profile,
): Promise<ProfileView | null> {
  if (!isSupabaseConfigured()) return mockGetProfile(handle, viewer);
  const row = await profileRowByHandle(handle);
  if (!row || !row.onboarded_at) return null;
  const supabase = await serverClient();

  const [{ data: projectData }, updates, stats, followed] = await Promise.all([
    supabase
      .from("projects")
      .select(
        "id,slug,title,summary,privacy,pinned_rank,updated_at,created_at,updates(published_at,images(position,key_thumb,key_standard,key_zoom,medium,caption))",
      )
      .eq("owner_id", row.id)
      .is("deleted_at", null),
    loadCards(
      (sb) =>
        sb
          .from("updates")
          .select(CARD_SELECT)
          .is("deleted_at", null)
          .eq("author_id", row.id)
          .order("published_at", { ascending: false })
          .limit(40),
      viewer?.id,
    ),
    supabase
      .from("profile_stats")
      .select("followers,following")
      .eq("user_id", row.id)
      .maybeSingle(),
    viewer
      ? supabase
          .from("follows")
          .select("followee_id")
          .eq("follower_id", viewer.id)
          .eq("followee_id", row.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const owner = toAuthor(row as unknown as OwnerRow) as Author;
  const projects: ProjectView[] = ((projectData ?? []) as ProjectRow[])
    .map((project) => {
      const updatesForProject = (project.updates ?? [])
        .slice()
        .sort((a, b) => b.published_at.localeCompare(a.published_at));
      const cover =
        toImages(updatesForProject[0]?.images ?? null)[0]?.src ?? undefined;
      return {
        id: project.id,
        ownerHandle: row.handle,
        slug: project.slug,
        title: project.title,
        summary: project.summary ?? undefined,
        privacy: project.privacy,
        pinned: project.pinned_rank,
        cover,
        createdAt: project.created_at,
        updatedAt: project.updated_at,
        owner,
        updateCount: (project.updates ?? []).length,
      };
    })
    .sort((a, b) => {
      if (a.pinned && b.pinned) return a.pinned - b.pinned;
      if (a.pinned) return -1;
      if (b.pinned) return 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });

  const statsRow = stats.data as { followers: number; following: number } | null;

  // The contact value comes from the signed-in-only view, never from the
  // public Profile row. A guest gets no value.
  const contact = viewer
    ? (
        await supabase
          .from("profiles_contact")
          .select("contact_url")
          .eq("id", row.id)
          .maybeSingle()
      ).data
    : null;

  return {
    profile: { ...toProfile(row), contact: contact?.contact_url ?? undefined },
    projects,
    updates,
    followers: Number(statsRow?.followers ?? 0),
    following: Number(statsRow?.following ?? 0),
    isFollowing: Boolean(followed.data),
    isSelf: viewer?.handle === row.handle,
  };
}

export async function getProjectBySlug(
  ownerHandle: string,
  slug: string,
  viewer?: Profile,
): Promise<{
  project: Project;
  owner: Profile;
  cards: FeedCard[];
  canView: boolean;
} | null> {
  if (!isSupabaseConfigured()) return mockGetProjectBySlug(ownerHandle, slug, viewer);
  const ownerRow = await profileRowByHandle(ownerHandle);
  if (!ownerRow) return null;
  const supabase = await serverClient();
  const { data } = await supabase
    .from("projects")
    .select("id,slug,title,summary,privacy,pinned_rank,updated_at,created_at")
    .eq("owner_id", ownerRow.id)
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();
  if (!data) return null;
  const row = data as ProjectRow;

  const cards = await loadCards(
    (sb) =>
      sb
        .from("updates")
        .select(CARD_SELECT)
        .is("deleted_at", null)
        .eq("project_id", row.id)
        .order("published_at", { ascending: false })
        .limit(40),
    viewer?.id,
  );

  return {
    project: {
      id: row.id,
      ownerHandle: ownerRow.handle,
      slug: row.slug,
      title: row.title,
      summary: row.summary ?? undefined,
      privacy: row.privacy,
      pinned: row.pinned_rank,
      cover: cards[0]?.images[0]?.src,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    },
    owner: toProfile(ownerRow),
    cards,
    canView: true,
  };
}

export interface CritiqueView extends Critique {
  author: Author;
}

export async function getCritiques(updateId: string): Promise<CritiqueView[]> {
  if (!isSupabaseConfigured()) return mockGetCritiques(updateId);
  const supabase = await serverClient();
  const { data } = await supabase
    .from("critiques")
    .select(
      "id,update_id,body,lens,parent_id,created_at,author:profiles!critiques_author_id_fkey(handle,display_name,role,city)",
    )
    .eq("update_id", updateId)
    .is("deleted_at", null)
    .order("created_at");
  const rows = (data ?? []) as unknown as {
    id: string;
    update_id: string;
    body: string;
    lens: string | null;
    parent_id: string | null;
    created_at: string;
    author: OwnerRow | null;
  }[];
  const result: CritiqueView[] = [];
  for (const row of rows) {
    const author = toAuthor(row.author);
    if (!author) continue;
    result.push({
      id: row.id,
      updateId: row.update_id,
      authorHandle: author.handle,
      body: row.body,
      lens: lensFromDb(row.lens),
      parentId: row.parent_id,
      createdAt: row.created_at,
      author,
    });
  }
  return result;
}

export async function getLensList(): Promise<Lens[]> {
  return ["Concept", "Spatial flow", "Massing", "Climate and site", "Tectonics", "Praise"];
}

export async function getSaved(viewer: Profile): Promise<FeedCard[]> {
  if (!isSupabaseConfigured()) return mockGetSaved(viewer);
  const supabase = await serverClient();
  const { data } = await supabase
    .from("saves")
    .select("update_id")
    .eq("user_id", viewer.id)
    .order("created_at", { ascending: false });
  const ids = (data ?? []).map((row) => row.update_id as string);
  if (!ids.length) return [];
  const cards = await loadCards(
    (sb) =>
      sb
        .from("updates")
        .select(CARD_SELECT)
        .is("deleted_at", null)
        .in("id", ids)
        .order("published_at", { ascending: false }),
    viewer.id,
  );
  return cards.map((card) => ({ ...card, saved: true }));
}

export async function getOwnerProjects(handle: string): Promise<ProjectView[]> {
  if (!isSupabaseConfigured()) return mockGetOwnerProjects(handle);
  const view = await getProfile(handle);
  return view?.projects ?? [];
}

export async function getFollowingIds(viewer: Profile): Promise<string[]> {
  if (!isSupabaseConfigured()) return mockGetFollowingIds(viewer);
  const supabase = await serverClient();
  const { data } = await supabase
    .from("follows")
    .select("followee_id")
    .eq("follower_id", viewer.id);
  return (data ?? []).map((row) => row.followee_id as string);
}

export async function getOwnUpdateCount(viewer: Profile): Promise<number> {
  if (!isSupabaseConfigured()) return mockGetOwnUpdateCount(viewer);
  const supabase = await serverClient();
  const { count } = await supabase
    .from("updates")
    .select("id", { count: "exact", head: true })
    .eq("author_id", viewer.id)
    .is("deleted_at", null);
  return count ?? 0;
}

export async function getSuggestedProfiles(
  viewer: Profile | undefined,
  limit = 3,
): Promise<Profile[]> {
  if (!isSupabaseConfigured()) return mockGetSuggestedProfiles(viewer, limit);
  const supabase = await serverClient();
  let query = supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .not("onboarded_at", "is", null)
    .order("created_at")
    .limit(limit);
  if (viewer) query = query.neq("id", viewer.id);
  const { data } = await query;
  return ((data ?? []) as ProfileRow[]).map(toProfile);
}

export async function getBlockedProfiles(viewer: Profile): Promise<Profile[]> {
  if (!isSupabaseConfigured()) return mockGetBlockedProfiles(viewer);
  const supabase = await serverClient();
  const { data } = await supabase
    .from("blocks")
    .select("blocked_id")
    .eq("blocker_id", viewer.id);
  const ids = (data ?? []).map((row) => row.blocked_id as string);
  if (!ids.length) return [];
  const { data: profiles } = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .in("id", ids);
  return ((profiles ?? []) as ProfileRow[]).map(toProfile);
}

export async function getSavedIds(viewer?: Profile): Promise<string[]> {
  if (!viewer) return [];
  if (!isSupabaseConfigured()) return mockGetSavedIds(viewer);
  const supabase = await serverClient();
  const { data } = await supabase
    .from("saves")
    .select("update_id")
    .eq("user_id", viewer.id);
  return (data ?? []).map((row) => row.update_id as string);
}

export async function getStats(): Promise<{
  profiles: number;
  projects: number;
  updates: number;
  critiques: number;
  cities: number;
}> {
  if (!isSupabaseConfigured()) return mockGetStats();
  const supabase = await serverClient();
  const count = async (table: string) => {
    const { count: total } = await supabase
      .from(table)
      .select("*", { count: "exact", head: true });
    return total ?? 0;
  };
  const [profiles, projects, updates, critiques, { data: cityRows }] =
    await Promise.all([
      count("profiles"),
      count("projects"),
      count("updates"),
      count("critiques"),
      supabase
        .from("profiles")
        .select("city")
        .not("onboarded_at", "is", null),
    ]);
  const cities = new Set(
    ((cityRows ?? []) as { city: string | null }[])
      .map((row) => row.city)
      .filter(Boolean),
  ).size;
  return { profiles, projects, updates, critiques, cities };
}
