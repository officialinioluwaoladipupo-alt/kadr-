import { NextResponse } from "next/server";
import { getViewer } from "@/lib/data/session";
import { isReadOnly } from "@/lib/data/settings";
import { getUsageBytes } from "@/lib/data/usage";
import { QUOTA_BYTES } from "@/lib/quota";
import { measureUploads } from "@/lib/media/stores";
import { isMediaKey } from "@/lib/media/keys";

/**
 * Confirms that every file arrived and returns the real byte count.
 * The quota is checked again, so two tabs cannot overshoot.
 */

interface CompleteBody {
  images?: {
    imageId?: string;
    keyThumb?: string;
    keyStandard?: string;
    keyZoom?: string | null;
  }[];
}

export async function POST(request: Request) {
  const viewer = await getViewer();
  if (!viewer)
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!viewer.onboardedAt)
    return NextResponse.json({ error: "Finish your Profile first." }, { status: 403 });
  if (await isReadOnly())
    return NextResponse.json(
      { error: "Kadr is read-only for a short time. Try later." },
      { status: 503 },
    );

  const body = (await request.json().catch(() => null)) as CompleteBody | null;
  const images = Array.isArray(body?.images) ? body!.images : [];
  if (images.length < 1 || images.length > 8)
    return NextResponse.json({ error: "Nothing to check." }, { status: 400 });

  for (const image of images) {
    if (
      !isMediaKey(image.keyThumb, viewer.id, "thumb") ||
      !isMediaKey(image.keyStandard, viewer.id, "standard") ||
      (image.keyZoom !== null &&
        image.keyZoom !== undefined &&
        !isMediaKey(image.keyZoom, viewer.id, "zoom"))
    )
      return NextResponse.json({ error: "Bad file key." }, { status: 400 });
  }

  const checked: { imageId: string; bytes: number }[] = [];
  let total = 0;

  for (const image of images) {
    const keys = [
      String(image.keyThumb),
      String(image.keyStandard),
      ...(image.keyZoom ? [String(image.keyZoom)] : []),
    ];
    const found = await measureUploads({ userId: viewer.id, keys });
    if (found.length !== keys.length)
      return NextResponse.json(
        {
          error: "Some files did not arrive. Try that image again.",
          imageId: image.imageId,
        },
        { status: 409 },
      );
    const bytes = found.reduce((sum, file) => sum + file.bytes, 0);
    total += bytes;
    checked.push({ imageId: String(image.imageId), bytes });
  }

  const used = await getUsageBytes(viewer.id);
  if (used + total > QUOTA_BYTES)
    return NextResponse.json(
      {
        error: "This Update passes your 150 MB. Remove an image or delete an old Update.",
        code: "quota",
        used,
        quota: QUOTA_BYTES,
      },
      { status: 413 },
    );

  return NextResponse.json({
    images: checked,
    total,
    used,
    quota: QUOTA_BYTES,
  });
}
