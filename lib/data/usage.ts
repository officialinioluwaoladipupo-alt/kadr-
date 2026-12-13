import { isSupabaseConfigured } from "@/lib/supabase/config";
import { serverClient } from "./db";
import { getMockStore } from "./mock-store";

/** Real bytes for one Profile. The images trigger keeps the row correct. */
export async function getUsageBytes(userId: string): Promise<number> {
  if (!isSupabaseConfigured()) {
    return getMockStore()
      .updates.filter((u) => !u.deletedAt && u.authorId === userId)
      .reduce(
        (sum, u) => sum + u.images.reduce((s, img) => s + img.bytes, 0),
        0,
      );
  }
  const supabase = await serverClient();
  const { data } = await supabase
    .from("usage")
    .select("bytes_used")
    .eq("user_id", userId)
    .maybeSingle();
  return Number(data?.bytes_used ?? 0);
}
