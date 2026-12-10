import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasEnvVars } from "../utils";

const SESSION_COOKIE = "kadr_session";

/** Routes that need a session. Guests go to Welcome. */
const PROTECTED = ["/new", "/saved", "/settings", "/onboarding"];

function needsSession(path: string) {
  return PROTECTED.some((route) => path === route || path.startsWith(`${route}/`));
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const path = request.nextUrl.pathname;

  // Demo session: a cookie holds the handle. This runs until Supabase is set.
  if (!hasEnvVars) {
    if (needsSession(path) && !request.cookies.get(SESSION_COOKIE)?.value) {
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

  const isPublic =
    path === "/" ||
    path.startsWith("/welcome") ||
    path.startsWith("/u/") ||
    path.startsWith("/p/") ||
    path.startsWith("/directory") ||
    path.startsWith("/auth") ||
    path.startsWith("/terms") ||
    path.startsWith("/privacy") ||
    path.startsWith("/takedown");

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/welcome";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
