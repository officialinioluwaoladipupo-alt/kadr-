import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createClient } from "@supabase/supabase-js";
import { serverClient } from "@/lib/data/db";
import { getMockStore } from "@/lib/data/mock-store";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { THUMB_BUCKET, mediaKey, thumbUrl, type UploadTarget } from "./keys";

/**
 * Signs the upload addresses. No file passes through Vercel.
 * With S3 values set, standard and zoom files go to that store.
 * Without them, all three renditions go to the public Supabase bucket, so
 * uploads work before you buy any storage.
 */

const LIFETIME_SECONDS = 15 * 60;

/**
 * B2 shows the endpoint as `s3.eu-central-003.backblazeb2.com`, so people
 * copy `s3.eu-central-003` into S3_REGION. B2 wants `eu-central-003` only.
 */
function cleanRegion(value?: string): string {
  const text = (value ?? "").trim().replace(/\/+$/, "");
  if (!text) return "auto";
  return text
    .replace(/^s3\./i, "")
    .replace(/\.backblazeb2\.com$/i, "")
    .replace(/^https?:\/\//i, "");
}

function s3Store() {
  const rawEndpoint = process.env.S3_ENDPOINT;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!rawEndpoint || !accessKeyId || !secretAccessKey) return null;
  const endpoint = /^https?:\/\//i.test(rawEndpoint)
    ? rawEndpoint
    : `https://${rawEndpoint}`;
  const client = new S3Client({
    region: cleanRegion(process.env.S3_REGION),
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    /* Path style works on B2 and R2. Set S3_FORCE_PATH_STYLE=false to change. */
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE !== "false",
  });
  return { client, bucket: process.env.S3_BUCKET ?? "kadr-media" };
}

/** Names only. Never values. */
export function missingMediaConfig(): string[] {
  const names: string[] = [];
  if (!process.env.S3_ENDPOINT) names.push("S3_ENDPOINT");
  if (!process.env.S3_ACCESS_KEY_ID) names.push("S3_ACCESS_KEY_ID");
  if (!process.env.S3_SECRET_ACCESS_KEY) names.push("S3_SECRET_ACCESS_KEY");
  return names;
}

/** The service role signs without a storage policy. The session works too. */
async function storageClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  if (service)
    return createClient(url, service, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  return serverClient();
}

export async function signUploads(input: {
  userId: string;
  draftId: string;
  images: { imageId: string; zoom: boolean }[];
}): Promise<UploadTarget[][]> {
  const store = s3Store();
  if (!store && !isSupabaseConfigured()) {
    return input.images.map((image) => {
      const renditions: ("thumb" | "standard" | "zoom")[] = image.zoom
        ? ["thumb", "standard", "zoom"]
        : ["thumb", "standard"];
      return renditions.map((rendition) => {
        const key = mediaKey({
          userId: input.userId,
          draftId: input.draftId,
          imageId: image.imageId,
          rendition,
        });
        return {
          rendition,
          store: "s3",
          key,
          url: `/api/media/${key}`,
          contentType: "image/webp",
        };
      });
    });
  }
  const supabase = await storageClient();
  const result: UploadTarget[][] = [];

  for (const image of input.images) {
    const targets: UploadTarget[] = [];

    const thumbKey = mediaKey({
      userId: input.userId,
      draftId: input.draftId,
      imageId: image.imageId,
      rendition: "thumb",
    });
    const { data, error } = await supabase.storage
      .from(THUMB_BUCKET)
      .createSignedUploadUrl(thumbKey, { upsert: true });
    if (error || !data)
      throw new Error("Could not sign the thumbnail upload. Is the bucket there?");
    targets.push({
      rendition: "thumb",
      store: "supabase",
      key: thumbKey,
      path: data.path,
      token: data.token,
      contentType: "image/webp",
    });

    const renditions: ("standard" | "zoom")[] = image.zoom
      ? ["standard", "zoom"]
      : ["standard"];
    for (const rendition of renditions) {
      const key = mediaKey({
        userId: input.userId,
        draftId: input.draftId,
        imageId: image.imageId,
        rendition,
      });

      /* Free start: the same public bucket holds every rendition. */
      if (!store) {
        const signed = await supabase.storage
          .from(THUMB_BUCKET)
          .createSignedUploadUrl(key, { upsert: true });
        if (signed.error || !signed.data)
          throw new Error("Could not sign the upload. Is the bucket there?");
        targets.push({
          rendition,
          store: "supabase",
          key,
          path: signed.data.path,
          token: signed.data.token,
          contentType: "image/webp",
        });
        continue;
      }

      const url = await getSignedUrl(
        store.client,
        new PutObjectCommand({
          Bucket: store.bucket,
          Key: key,
          ContentType: "image/webp",
        }),
        { expiresIn: LIFETIME_SECONDS },
      );
      targets.push({
        rendition,
        store: "s3",
        key,
        url,
        contentType: "image/webp",
      });
    }

    result.push(targets);
  }

  return result;
}

export interface MeasuredFile {
  key: string;
  bytes: number;
}

/**
 * Confirms that the files arrived, and returns their real size.
 * Looks in the Supabase bucket first, then in the S3 store.
 */
export async function measureUploads(input: {
  userId: string;
  keys: string[];
}): Promise<MeasuredFile[]> {
  const found: MeasuredFile[] = [];
  const store = s3Store();

  if (!store && !isSupabaseConfigured()) {
    const media = getMockStore().media;
    for (const key of input.keys) {
      if (!key.startsWith(`u/${input.userId}/`)) continue;
      const item = media.get(key);
      if (item && item.bytes > 0) found.push({ key, bytes: item.bytes });
    }
    return found;
  }

  for (const key of input.keys) {
    if (!key.startsWith(`u/${input.userId}/`)) continue;

    const response = await fetch(thumbUrl(key), {
      method: "HEAD",
      cache: "no-store",
    });
    const bytes = Number(response.headers.get("content-length") ?? 0);
    if (response.ok && bytes > 0) {
      found.push({ key, bytes });
      continue;
    }

    if (!store) continue;
    try {
      const head = await store.client.send(
        new HeadObjectCommand({ Bucket: store.bucket, Key: key }),
      );
      if (head.ContentLength && head.ContentLength > 0)
        found.push({ key, bytes: Number(head.ContentLength) });
    } catch {
      /* a missing object is not an error here; the caller reports it */
    }
  }

  return found;
}

/**
 * Reads one file from the S3 store for the private bucket. The app answers
 * `/api/media/<key>` itself, so a private bucket needs no public link.
 */
export async function getMediaObject(key: string): Promise<{
  body: ReadableStream;
  contentType: string;
  bytes?: number;
} | null> {
  const store = s3Store();
  if (!store) {
    if (!isSupabaseConfigured()) {
      const entry = getMockStore().media.get(key);
      if (!entry) return null;
      const body = new ReadableStream({
        start(controller) {
          controller.enqueue(entry.data);
          controller.close();
        },
      });
      return {
        body,
        contentType: entry.contentType,
        bytes: entry.bytes,
      };
    }
    return null;
  }
  try {
    const result = await store.client.send(
      new GetObjectCommand({ Bucket: store.bucket, Key: key }),
    );
    const body = result.Body?.transformToWebStream();
    if (!body) return null;
    return {
      body: body as ReadableStream,
      contentType: result.ContentType ?? "image/webp",
      bytes: result.ContentLength,
    };
  } catch {
    return null;
  }
}

export interface StoredObject {
  key: string;
  bytes: number;
  at: Date;
}

/** Every thumbnail in the Supabase bucket. Walks the fixed depth-4 tree. */
export async function listThumbObjects(): Promise<StoredObject[]> {
  const supabase = await storageClient();
  const bucket = supabase.storage.from(THUMB_BUCKET);
  const found: StoredObject[] = [];

  async function walk(prefix: string, depth: number) {
    if (depth > 5) return;
    let offset = 0;
    for (;;) {
      const { data, error } = await bucket.list(prefix, { limit: 1000, offset });
      if (error) throw new Error(error.message);
      const items = data ?? [];
      for (const item of items) {
        const key = prefix ? `${prefix}/${item.name}` : item.name;
        /* A folder has no id and no metadata. */
        if (!item.id && !item.metadata) {
          await walk(key, depth + 1);
          continue;
        }
        found.push({
          key,
          bytes: Number(item.metadata?.size ?? 0),
          at: new Date(item.updated_at ?? item.created_at ?? Date.now()),
        });
      }
      if (items.length < 1000) return;
      offset += items.length;
    }
  }

  await walk("", 0);
  return found;
}

/** Every file in the S3-compatible bucket. */
export async function listMediaObjects(): Promise<StoredObject[]> {
  const store = s3Store();
  if (!store) return [];

  const found: StoredObject[] = [];
  let token: string | undefined;
  do {
    const page = await store.client.send(
      new ListObjectsV2Command({
        Bucket: store.bucket,
        ContinuationToken: token,
      }),
    );
    for (const item of page.Contents ?? []) {
      if (!item.Key) continue;
      found.push({
        key: item.Key,
        bytes: Number(item.Size ?? 0),
        at: item.LastModified ?? new Date(0),
      });
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);

  return found;
}

/** Deletes in batches, from either store. Returns the count removed. */
export async function removeObjects(
  files: { store: "supabase" | "s3"; key: string }[],
): Promise<number> {
  let removed = 0;

  const thumbs = files.filter((file) => file.store === "supabase").map((file) => file.key);
  if (thumbs.length) {
    const supabase = await storageClient();
    for (let index = 0; index < thumbs.length; index += 100) {
      const batch = thumbs.slice(index, index + 100);
      const { error } = await supabase.storage.from(THUMB_BUCKET).remove(batch);
      if (!error) removed += batch.length;
    }
  }

  const media = files.filter((file) => file.store === "s3").map((file) => file.key);
  const store = s3Store();
  if (media.length && store) {
    for (let index = 0; index < media.length; index += 1000) {
      const batch = media.slice(index, index + 1000).map((Key) => ({ Key }));
      const { Errors } = await store.client.send(
        new DeleteObjectsCommand({
          Bucket: store.bucket,
          Delete: { Objects: batch, Quiet: true },
        }),
      );
      removed += batch.length - (Errors?.length ?? 0);
    }
  }

  return removed;
}
