import { isSupabaseConfigured } from "@/lib/supabase/config";
import { serverClient } from "./db";
import { getMockStore } from "./mock-store";

/** The quota numbers live in lib/quota.ts so the browser can read them too. */
export { QUOTA_BYTES, ALERT_AT } from "../quota";

export async function getSetting(key: string): Promise<string | null> {
  if (!isSupabaseConfigured()) {
    return getMockStore().settings[key] ?? null;
  }
  const supabase = await serverClient();
  const { data } = await supabase
    .from("settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  return (data?.value as string | undefined) ?? null;
}

/** The read-only kill switch. Posting stops while it is on. */
export async function isReadOnly(): Promise<boolean> {
  return (await getSetting("kill_switch")) === "on";
}

export async function currentWave(): Promise<number> {
  return Number((await getSetting("wave")) ?? "1");
}

/** Write an analytics event. Names come from docs/metrics.md. */
export async function logEvent(
  name: string,
  props: Record<string, string | number | boolean> = {},
): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const supabase = await serverClient();
  await supabase.rpc("log_event", { name, props });
}
