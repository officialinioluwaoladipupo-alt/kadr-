import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import {
  listMediaObjects,
  listThumbObjects,
  removeObjects,
  type StoredObject,
} from "@/lib/media/stores";
import { cronGuard } from "@/lib/cron";

/**
 * Nightly orphan sweep. Deletes files that no `images` row points to, once
 * they are older than 24 hours. A failed upload leaves a file; this removes it.
 * Needs SUPABASE_SERVICE_ROLE_KEY and CRON_SECRET.
 */

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MIN_AGE_MS = 24 * 60 * 60 * 1000;
const PAGE = 1000;

export async function GET(request: Request) {
  const denied = cronGuard(request);
  if (denied) return denied;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return NextResponse.json(
      { error: "Set SUPABASE_SERVICE_ROLE_KEY to run this job." },
      { status: 501 },
    );
  }

  const admin = createClient(url, key, { auth: { persistSession: false } });

  const used = new Set<string>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from("images")
      .select("key_thumb,key_standard,key_zoom")
      .range(from, from + PAGE - 1);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const rows = data ?? [];
    for (const row of rows) {
      for (const value of [row.key_thumb, row.key_standard, row.key_zoom]) {
        if (value) used.add(String(value));
      }
    }
    if (rows.length < PAGE) break;
  }

  if (used.size === 0) {
    return NextResponse.json({
      checked: true,
      orphans: 0,
      removed: 0,
      skipped: "No images rows. Nothing deleted.",
    });
  }

  let thumbs: StoredObject[] = [];
  let media: StoredObject[] = [];
  try {
    [thumbs, media] = await Promise.all([listThumbObjects(), listMediaObjects()]);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message },
      { status: 500 },
    );
  }

  const now = Date.now();
  const stale = (file: StoredObject) =>
    file.key.startsWith("u/") &&
    !used.has(file.key) &&
    now - file.at.getTime() > MIN_AGE_MS;

  const orphans = [
    ...thumbs.filter(stale).map((file) => ({ store: "supabase" as const, key: file.key, bytes: file.bytes })),
    ...media.filter(stale).map((file) => ({ store: "s3" as const, key: file.key, bytes: file.bytes })),
  ];

  if (!orphans.length) {
    return NextResponse.json({
      checked: true,
      thumbs: thumbs.length,
      media: media.length,
      orphans: 0,
      removed: 0,
    });
  }

  const removed = await removeObjects(
    orphans.map(({ store, key: objectKey }) => ({ store, key: objectKey })),
  ).catch(() => 0);

  return NextResponse.json({
    checked: true,
    thumbs: thumbs.length,
    media: media.length,
    orphans: orphans.length,
    removed,
    bytes: orphans.reduce((sum, file) => sum + file.bytes, 0),
  });
}
