/**
 * Media keys and public addresses. Pure: safe in the browser and on the server.
 * A rendition always goes to the same store, so the column name in `images`
 * tells you where the file is.
 */

export type Rendition = "thumb" | "standard" | "zoom";

export interface UploadTarget {
  rendition: Rendition;
  store: "supabase" | "s3";
  key: string;
  contentType: "image/webp";
  /** Supabase only: the path and token for uploadToSignedUrl. */
  path?: string;
  token?: string;
  /** S3 store only: the signed PUT address. */
  url?: string;
}

export const THUMB_BUCKET = process.env.NEXT_PUBLIC_THUMB_BUCKET ?? "kadr-thumbs";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const MEDIA_URL = (process.env.NEXT_PUBLIC_MEDIA_URL ?? "").replace(/\/+$/, "");

/** Seed rows and old drafts hold full links or data URLs. Return them as they are. */
const PASSTHROUGH = /^(https?:|data:|blob:|\/)/;

/** A thumbnail sits in the public Supabase bucket. */
export function thumbUrl(key: string): string {
  if (!key || PASSTHROUGH.test(key)) return key;
  return `${SUPABASE_URL}/storage/v1/object/public/${THUMB_BUCKET}/${key}`;
}

/**
 * A standard or zoom file. With no S3 store, every file sits in the public
 * Supabase bucket. With a public S3 host, use NEXT_PUBLIC_MEDIA_URL. With a
 * private bucket, use the app's own link, which reads the file with the key.
 */
export function mediaUrl(key: string): string {
  if (!key || PASSTHROUGH.test(key)) return key;
  if (!process.env.S3_ENDPOINT) {
    if (!SUPABASE_URL) return `/api/media/${key}`;
    return thumbUrl(key);
  }
  if (MEDIA_URL) return `${MEDIA_URL}/${key}`;
  return `/api/media/${key}`;
}

/** The file name for one rendition. */
export function renditionFile(rendition: Rendition): string {
  return rendition === "thumb"
    ? "thumb.webp"
    : rendition === "standard"
      ? "std.webp"
      : "zoom.webp";
}

/** The key path. No user content in it, and no guessing from it. */
export function mediaKey(input: {
  userId: string;
  draftId: string;
  imageId: string;
  rendition: Rendition;
}): string {
  return `u/${input.userId}/d/${input.draftId}/${input.imageId}/${renditionFile(input.rendition)}`;
}

/** The shape of a key this app makes. Nothing else is a real file. */
const KEY_RE =
  /^u\/[^/\s]{1,64}\/d\/[a-z0-9_-]{4,40}\/[a-z0-9_-]{4,40}\/(thumb|std|zoom)\.webp$/i;

/**
 * True when a key is one this app made for this user and this rendition.
 * A signed-in user cannot point a row at another user's file.
 */
export function isMediaKey(
  key: string | null | undefined,
  userId: string,
  rendition: Rendition,
): boolean {
  if (typeof key !== "string" || !KEY_RE.test(key)) return false;
  if (!key.startsWith(`u/${userId}/`)) return false;
  return key.endsWith(`/${renditionFile(rendition)}`);
}
