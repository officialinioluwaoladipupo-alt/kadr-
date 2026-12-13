import { serverClient } from "./db";

/** Real bytes for one Profile. The images trigger keeps the row correct. */
export async function getUsageBytes(userId: string): Promise<number> {
  const supabase = await serverClient();
  const { data } = await supabase
    .from("usage")
    .select("bytes_used")
    .eq("user_id", userId)
    .maybeSingle();
  return Number(data?.bytes_used ?? 0);
}
