import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv, hasSupabaseEnv } from "@/lib/supabase";

type CookieToSet = {
  name: string;
  value: string;
  options?: Record<string, unknown>;
};

function buildRedirectResponse(url: URL, cookiesToSet: CookieToSet[]) {
  const response = NextResponse.redirect(url);

  cookiesToSet.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options as never);
  });

  return response;
}

export async function updateSession(request: NextRequest) {
  if (!hasSupabaseEnv) {
    return NextResponse.next({ request });
  }

  const { supabaseKey, supabaseUrl } = getSupabaseEnv();

  let cookiesToApply: CookieToSet[] = [];
  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(nextCookies) {
        cookiesToApply = nextCookies;

        nextCookies.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        nextCookies.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options as never);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  if (!user && pathname.startsWith("/dashboard")) {
    return buildRedirectResponse(new URL("/login", request.url), cookiesToApply);
  }

  if (user && (pathname === "/login" || pathname === "/register")) {
    return buildRedirectResponse(new URL("/dashboard", request.url), cookiesToApply);
  }

  return response;
}
