import { type NextRequest } from "next/server";
import { createClient } from "@/utils/supabase/middleware";

// Refreshes the Supabase session cookie on every request so it never expires
// silently. Must be named `proxy` in Next.js 16+.
export function proxy(request: NextRequest) {
  return createClient(request);
}

export const config = {
  matcher: [
    // Run on all paths except static files and Next.js internals
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
