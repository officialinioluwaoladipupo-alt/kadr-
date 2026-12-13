import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Cron jobs carry a secret, never a cookie. A missing secret means the job
 * does not run. A delete job must never become a public door.
 * Vercel sends `Authorization: Bearer $CRON_SECRET` when you set that value.
 */
export function cronGuard(request: Request): Response | null {
  const secret = process.env.CRON_SECRET;
  if (!secret)
    return NextResponse.json(
      { error: "Set CRON_SECRET to run this job." },
      { status: 503 },
    );

  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return unauthorized();

  const given = Buffer.from(token);
  const wanted = Buffer.from(secret);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted))
    return unauthorized();

  return null;
}

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
