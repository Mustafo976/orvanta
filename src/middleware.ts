import { NextRequest, NextResponse } from "next/server";
import { ACCOUNTS_ENABLED } from "@/lib/config";
import { contentSecurityPolicy } from "@/lib/csp";
import { updateSession } from "@/lib/supabase/middleware";

// A brake against runaway scripts. The count lives in each server instance, so it limits
// abuse but is not an exact site-wide quota.
const hits = new Map<string, { count: number; until: number }>();

function tooMany(key: string, max: number) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const entry = hits.get(key);
  if (!entry || entry.until < now) { hits.set(key, { count: 1, until: now + 60000 }); return false; }
  return ++entry.count > max;
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path.startsWith("/api/")) {
    const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0] || "local";
    const heavy = path === "/api/ndvi";
    if (tooMany(`${ip}|${heavy ? "ndvi" : "api"}`, heavy ? 6 : 120)) {
      return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429, headers: { "Retry-After": "60" } });
    }
    const passed = NextResponse.next();
    passed.headers.set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
    return passed;
  }
  const nonce = btoa(crypto.randomUUID());
  const csp = contentSecurityPolicy(nonce);
  if (!ACCOUNTS_ENABLED) {
    if (path === "/account" || path.startsWith("/account/") || path.startsWith("/auth/")) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }
  // Next.js reads the nonce from the request header and puts it on its own scripts.
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const response = ACCOUNTS_ENABLED ? await updateSession(new NextRequest(request, { headers })) : NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|icons/|images/|og-image.svg|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
