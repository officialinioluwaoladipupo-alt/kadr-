import { NextResponse } from "next/server";
import { getViewer } from "@/lib/data/session";
import { isReadOnly } from "@/lib/data/settings";
import { getUsageBytes } from "@/lib/data/usage";
import { QUOTA_BYTES } from "@/lib/quota";
import { signUploads } from "@/lib/media/stores";

/**
 * Hands out signed upload addresses. The browser PUTs the files itself.
 * Checks: session, Onboarding, kill switch, image count, zoom count, quota.
 */

const ID_RE = /^[a-z0-9_-]{4,40}$/i;

interface BeginBody {
  draftId?: string;
  images?: { imageId?: string; zoom?: boolean; bytes?: number }[];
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

  const body = (await request.json().catch(() => null)) as BeginBody | null;
  const draftId = String(body?.draftId ?? "");
  const images = Array.isArray(body?.images) ? body!.images : [];

  if (!ID_RE.test(draftId))
    return NextResponse.json({ error: "Start the draft again." }, { status: 400 });
  if (images.length < 1 || images.length > 8)
    return NextResponse.json({ error: "Add one to eight images." }, { status: 400 });
  if (images.filter((image) => image.zoom).length > 2)
    return NextResponse.json(
      { error: "Mark two images as zoomable at most." },
      { status: 400 },
    );
  if (images.some((image) => !ID_RE.test(String(image.imageId ?? ""))))
    return NextResponse.json({ error: "Start the draft again." }, { status: 400 });

  const estimated = images.reduce(
    (sum, image) => sum + Math.max(0, Number(image.bytes) || 0),
    0,
  );
  const used = await getUsageBytes(viewer.id);
  if (used + estimated > QUOTA_BYTES)
    return NextResponse.json(
      {
        error: "This Update passes your 150 MB. Remove an image or delete an old Update.",
        code: "quota",
        used,
        quota: QUOTA_BYTES,
      },
      { status: 413 },
    );

  try {
    const targets = await signUploads({
      userId: viewer.id,
      draftId,
      images: images.map((image) => ({
        imageId: String(image.imageId),
        zoom: Boolean(image.zoom),
      })),
    });
    return NextResponse.json({
      used,
      quota: QUOTA_BYTES,
      images: targets.map((list, index) => ({
        imageId: String(images[index].imageId),
        targets: list,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not sign the upload." },
      { status: 500 },
    );
  }
}
