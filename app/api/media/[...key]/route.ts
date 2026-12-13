import { NextResponse } from "next/server";
import { getMediaObject } from "@/lib/media/stores";
import { thumbUrl } from "@/lib/media/keys";

/**
 * Serves a standard or zoom file from a private bucket.
 * Only the fixed key shape is allowed. Every key is unique, so the answer can
 * stay in the browser cache and at the edge for a year.
 */

const KEY_RE =
  /^u\/[^/\s]{1,64}\/d\/[a-z0-9_-]{4,40}\/[a-z0-9_-]{4,40}\/(thumb|std|zoom)\.webp$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key } = await params;
  const path = (key ?? []).join("/");

  if (!KEY_RE.test(path))
    return new NextResponse("Not found", { status: 404 });

  const object = await getMediaObject(path);
  if (!object) {
    /* A file from the free-start time sits in the public Supabase bucket. */
    return NextResponse.redirect(thumbUrl(path), 302);
  }

  return new Response(object.body, {
    headers: {
      "Content-Type": object.contentType,
      ...(object.bytes ? { "Content-Length": String(object.bytes) } : {}),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
