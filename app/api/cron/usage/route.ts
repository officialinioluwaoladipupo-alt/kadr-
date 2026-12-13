import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { ALERT_AT, QUOTA_BYTES } from "@/lib/data/settings";
import { cronGuard } from "@/lib/cron";

/**
 * Daily usage check. Alerts when a Profile passes 70% of its 150 MB.
 * Needs SUPABASE_SERVICE_ROLE_KEY and CRON_SECRET.
 */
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
  const { data, error } = await admin
    .from("usage")
    .select("user_id,bytes_used")
    .gte("bytes_used", Math.floor(QUOTA_BYTES * ALERT_AT));

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = (data ?? []).filter(
    (row) => Number(row.bytes_used) >= QUOTA_BYTES * ALERT_AT,
  );

  if (rows.length && process.env.ALERT_WEBHOOK_URL) {
    await fetch(process.env.ALERT_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `${rows.length} Profile(s) passed 70% of the media quota.`,
        rows,
      }),
    }).catch(() => undefined);
  }

  return NextResponse.json({ checked: true, over: rows.length });
}
