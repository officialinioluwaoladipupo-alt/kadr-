import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { DEMO_COOKIE, isSupabaseConfigured } from "./config";

/** Routes a guest may read. */
const PUBLIC = [
  "/",
  "/welcome",
  "/u/",
  "/p/",
  "/directory",
  "/auth",
  "/manifest.webmanifest",
  "/robots.txt",
  "/sitemap.xml",
  "/terms",
  "/privacy",
  "/takedown",
  // API routes answer for themselves. Cron jobs carry a secret, not a cookie.
  "/api/",
];

function isPublic(path: string) {
  return PUBLIC.some(
    (route) => path === route || (route !== "/" && path.startsWith(route)),
  );
}

export async function updateSession(request: NextRequest) {
  // /@handle is the short Profile link. Serve /u/handle without a redirect,
  // so the address bar keeps the short form.
  const shortProfile = request.nextUrl.pathname.match(/^\/@([a-zA-Z0-9_]{3,20})\/?$/);
  if (shortProfile) {
    const url = request.nextUrl.clone();
    url.pathname = `/u/${shortProfile[1].toLowerCase()}`;
    return NextResponse.rewrite(url);
  }

  let supabaseResponse = NextResponse.next({ request });

  if (!isSupabaseConfigured()) {
    const demoUser = request.cookies.get(DEMO_COOKIE)?.value;
    const path = request.nextUrl.pathname;
    if (!demoUser && !isPublic(path)) {
      const url = request.nextUrl.clone();
      url.pathname = "/welcome";
      url.search = "";
      return NextResponse.redirect(url);
    }
    return supabaseResponse;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not run code between createServerClient and getClaims().
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims;
  const path = request.nextUrl.pathname;

  if (!user && !isPublic(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/welcome";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
