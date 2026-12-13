export type Role =
  | "Student"
  | "Intern"
  | "Architect"
  | "Visualiser"
  | "Studio"
  | "Other";

export type Medium =
  | "Hand-drawn"
  | "Physical model"
  | "CAD / BIM"
  | "Render 3D"
  | "Site photo"
  | "AI-assisted";

export type Lens =
  | "Concept"
  | "Spatial flow"
  | "Massing"
  | "Climate and site"
  | "Tectonics"
  | "Praise";

export type Privacy = "public" | "profile_only";

export interface Profile {
  id: string;
  handle: string;
  name: string;
  role: Role;
  affiliation?: string;
  city?: string;
  openToWork: boolean;
  workTags: string[];
  contact?: string;
  bio?: string;
  onboardedAt: string | null;
  joinedAt: string;
}

export interface Project {
  id: string;
  ownerHandle: string;
  slug: string;
  title: string;
  summary?: string;
  privacy: Privacy;
  pinned: number | null;
  cover?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PostImage {
  src: string;
  /** The large file. Falls back to `src` when there is none. */
  zoomSrc?: string;
  medium: Medium;
  caption?: string;
  zoomable: boolean;
}

export interface Update {
  id: string;
  projectId: string;
  authorHandle: string;
  caption: string;
  images: PostImage[];
  createdAt: string;
}

export interface Critique {
  id: string;
  updateId: string;
  authorHandle: string;
  body: string;
  lens?: Lens;
  parentId: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterHandle: string;
  targetType: "profile" | "update" | "critique";
  targetId: string;
  reason: string;
  note?: string;
  createdAt: string;
}

/** A pair key is `${a}:${b}`. Composite keys keep the store small. */
export interface Db {
  profiles: Profile[];
  projects: Project[];
  updates: Update[];
  critiques: Critique[];
  likes: string[];
  saves: string[];
  follows: string[];
  reports: Report[];
  blocks: string[];
  version: number;
}
