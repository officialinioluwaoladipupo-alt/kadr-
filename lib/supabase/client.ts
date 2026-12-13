import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) {
    return {
      auth: {
        signOut: async () => ({ error: null }),
      },
      storage: {
        from: () => ({
          uploadToSignedUrl: async () => ({
            error: new Error("Supabase storage is not configured."),
          }),
        }),
      },
    } as unknown as ReturnType<typeof createBrowserClient>;
  }
  return createBrowserClient(url, key);
}
