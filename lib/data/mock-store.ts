import type { Lens, Medium, Privacy, Profile } from "./types";

export interface MockProject {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  summary?: string;
  privacy: Privacy;
  pinnedRank: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface MockImage {
  position: number;
  keyThumb: string;
  keyStandard: string;
  keyZoom: string | null;
  bytes: number;
  medium: Medium;
  caption?: string;
  width: number;
  height: number;
}

export interface MockUpdate {
  id: string;
  projectId: string;
  authorId: string;
  caption: string;
  images: MockImage[];
  createdAt: string;
  deletedAt: string | null;
}

export interface MockCritique {
  id: string;
  updateId: string;
  authorId: string;
  body: string;
  lens?: Lens;
  parentId: string | null;
  createdAt: string;
}

export interface MockMediaEntry {
  bytes: number;
  contentType: string;
  data: Uint8Array;
}

export interface MockStore {
  profiles: Profile[];
  projects: MockProject[];
  updates: MockUpdate[];
  critiques: MockCritique[];
  follows: { followerId: string; followeeId: string }[];
  likes: { userId: string; updateId: string }[];
  saves: { userId: string; updateId: string; createdAt: string }[];
  blocks: { blockerId: string; blockedId: string }[];
  reports: {
    id: string;
    reporterId: string;
    targetType: string;
    targetId: string;
    reason: string;
    note?: string | null;
    createdAt: string;
  }[];
  settings: Record<string, string>;
  media: Map<string, MockMediaEntry>;
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

function createInitialStore(): MockStore {
  return {
    profiles: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        handle: "adaeze",
        name: "Adaeze Okafor",
        role: "Architect",
        affiliation: "Okafor Atelier",
        city: "Lagos",
        openToWork: false,
        workTags: [],
        contact: "https://adaeze.example.com",
        bio: "Working on climate-first housing in Lagos.",
        onboardedAt: daysAgo(40),
        joinedAt: daysAgo(40),
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        handle: "tunde",
        name: "Tunde Bello",
        role: "Student",
        affiliation: "University of Lagos",
        city: "Lagos",
        openToWork: true,
        workTags: ["SIWES", "NYSC"],
        contact: "https://tunde.example.com",
        bio: "Final year. Massing and timber.",
        onboardedAt: daysAgo(30),
        joinedAt: daysAgo(30),
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        handle: "kwame",
        name: "Kwame Mensah",
        role: "Visualiser",
        affiliation: "Mensah Visuals",
        city: "Accra",
        openToWork: true,
        workTags: ["Freelance"],
        contact: "https://kwame.example.com",
        bio: "Models and renders for small studios.",
        onboardedAt: daysAgo(25),
        joinedAt: daysAgo(25),
      },
      {
        id: "44444444-4444-4444-8444-444444444444",
        handle: "zara_studio",
        name: "Zara Studio",
        role: "Studio",
        affiliation: "Zara Studio",
        city: "Abuja",
        openToWork: false,
        workTags: [],
        contact: "https://zara.example.com",
        bio: "A two-person studio. Public work and process.",
        onboardedAt: daysAgo(20),
        joinedAt: daysAgo(20),
      },
    ],
    projects: [
      {
        id: "a1111111-1111-4111-8111-111111111111",
        ownerId: "11111111-1111-4111-8111-111111111111",
        slug: "court-house",
        title: "Court House",
        summary: "A small courtyard house in Ibadan. Climate first.",
        privacy: "public",
        pinnedRank: 1,
        createdAt: daysAgo(20),
        updatedAt: daysAgo(2),
      },
      {
        id: "a2222222-2222-4222-8222-222222222222",
        ownerId: "22222222-2222-4222-8222-222222222222",
        slug: "market-pavilion",
        title: "Market Pavilion",
        summary: "Thesis project. A timber pavilion for a Lagos market.",
        privacy: "public",
        pinnedRank: null,
        createdAt: daysAgo(12),
        updatedAt: daysAgo(5),
      },
      {
        id: "a3333333-3333-4333-8333-333333333333",
        ownerId: "44444444-4444-4444-8444-444444444444",
        slug: "library-fit-out",
        title: "Library Fit-out",
        summary: "Reading room for a school in Abuja. Private to signed-in readers.",
        privacy: "profile_only",
        pinnedRank: null,
        createdAt: daysAgo(9),
        updatedAt: daysAgo(4),
      },
    ],
    updates: [
      {
        id: "b1111111-1111-4111-8111-222222222222",
        projectId: "a1111111-1111-4111-8111-111111111111",
        authorId: "11111111-1111-4111-8111-111111111111",
        caption: "Section B-B through the courtyard.",
        images: [
          {
            position: 0,
            keyThumb: "/seed/section.jpg",
            keyStandard: "/seed/section.jpg",
            keyZoom: "/seed/section.jpg",
            bytes: 140000,
            medium: "CAD / BIM",
            caption: "Section B-B",
            width: 1400,
            height: 1050,
          },
        ],
        createdAt: daysAgo(2),
        deletedAt: null,
      },
      {
        id: "b3333333-3333-4333-8333-333333333333",
        projectId: "a3333333-3333-4333-8333-333333333333",
        authorId: "44444444-4444-4444-8444-444444444444",
        caption: "Reading room, before the shelves.",
        images: [
          {
            position: 0,
            keyThumb: "/seed/render.jpg",
            keyStandard: "/seed/render.jpg",
            keyZoom: null,
            bytes: 160000,
            medium: "Render 3D",
            caption: "Street view at dusk",
            width: 1400,
            height: 1050,
          },
        ],
        createdAt: daysAgo(4),
        deletedAt: null,
      },
      {
        id: "b2222222-2222-4222-8222-222222222222",
        projectId: "a2222222-2222-4222-8222-222222222222",
        authorId: "22222222-2222-4222-8222-222222222222",
        caption: "Timber frame study. Learning the joint.",
        images: [
          {
            position: 0,
            keyThumb: "/seed/site.jpg",
            keyStandard: "/seed/site.jpg",
            keyZoom: null,
            bytes: 150000,
            medium: "Site photo",
            caption: "North elevation, week 6",
            width: 1400,
            height: 1050,
          },
        ],
        createdAt: daysAgo(5),
        deletedAt: null,
      },
      {
        id: "b1111111-1111-4111-8111-111111111111",
        projectId: "a1111111-1111-4111-8111-111111111111",
        authorId: "11111111-1111-4111-8111-111111111111",
        caption: "First massing pass. Two courts, one roof.",
        images: [
          {
            position: 0,
            keyThumb: "/seed/massing.jpg",
            keyStandard: "/seed/massing.jpg",
            keyZoom: null,
            bytes: 120000,
            medium: "Physical model",
            caption: "Massing model, 1:200",
            width: 1400,
            height: 1050,
          },
          {
            position: 1,
            keyThumb: "/seed/sketch.jpg",
            keyStandard: "/seed/sketch.jpg",
            keyZoom: "/seed/sketch.jpg",
            bytes: 90000,
            medium: "Hand-drawn",
            caption: "Concept, week 1",
            width: 1400,
            height: 1050,
          },
        ],
        createdAt: daysAgo(9),
        deletedAt: null,
      },
    ],
    critiques: [
      {
        id: "c1111111-1111-4111-8111-111111111111",
        updateId: "b1111111-1111-4111-8111-111111111111",
        authorId: "22222222-2222-4222-8222-222222222222",
        body: "The second court feels tight against the site edge. Push it 600 mm and the entry reads better.",
        lens: "Spatial flow",
        parentId: null,
        createdAt: daysAgo(8),
      },
      {
        id: "c1111111-1111-4111-8111-222222222222",
        updateId: "b1111111-1111-4111-8111-111111111111",
        authorId: "33333333-3333-4333-8333-333333333333",
        body: "Good shading. Show the wall build-up in the next Update.",
        lens: "Tectonics",
        parentId: null,
        createdAt: daysAgo(1),
      },
    ],
    follows: [
      {
        followerId: "22222222-2222-4222-8222-222222222222",
        followeeId: "11111111-1111-4111-8111-111111111111",
      },
      {
        followerId: "33333333-3333-4333-8333-333333333333",
        followeeId: "11111111-1111-4111-8111-111111111111",
      },
      {
        followerId: "11111111-1111-4111-8111-111111111111",
        followeeId: "22222222-2222-4222-8222-222222222222",
      },
    ],
    likes: [
      {
        userId: "22222222-2222-4222-8222-222222222222",
        updateId: "b1111111-1111-4111-8111-111111111111",
      },
      {
        userId: "33333333-3333-4333-8333-333333333333",
        updateId: "b1111111-1111-4111-8111-111111111111",
      },
    ],
    saves: [],
    blocks: [],
    reports: [],
    settings: {
      wave: "0",
      kill_switch: "off",
      terms_version: "2026-12-01",
      privacy_version: "2026-12-01",
    },
    media: new Map(),
  };
}

const globalForMock = globalThis as typeof globalThis & {
  __kadrMockStore?: MockStore;
};

export function getMockStore(): MockStore {
  if (!globalForMock.__kadrMockStore) {
    globalForMock.__kadrMockStore = createInitialStore();
  }
  return globalForMock.__kadrMockStore;
}

export const DEMO_ACCOUNTS: Record<string, string> = {
  "ada@kadr.demo": "11111111-1111-4111-8111-111111111111",
  "tunde@kadr.demo": "22222222-2222-4222-8222-222222222222",
  "kwame@kadr.demo": "33333333-3333-4333-8333-333333333333",
  "zara@kadr.demo": "44444444-4444-4444-8444-444444444444",
};
