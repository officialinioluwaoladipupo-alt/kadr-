import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeOrigin } from "@/lib/origin";

/** Google sends the visitor back here with a code. Trade it for a session. */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const invite = searchParams.get("invite") ?? "";
  const rawNext = searchParams.get("next") ?? "";
  const next =
    rawNext.startsWith("/") &&
    !rawNext.startsWith("//") &&
    !rawNext.includes("\\")
      ? rawNext
      : "";

  const origin = safeOrigin(request.headers);

  if (!code) return NextResponse.redirect(`${origin}/welcome?error=auth`);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/welcome?error=auth`);

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.redirect(`${origin}/welcome?error=auth`);

  const { data: profile } = await supabase
    .from("profiles")
    .select("handle,onboarded_at")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (!profile?.onboarded_at) {
    const query = invite ? `?invite=${encodeURIComponent(invite)}` : "";
    return NextResponse.redirect(`${origin}/onboarding${query}`);
  }

  return NextResponse.redirect(`${origin}${next || "/"}`);
}
