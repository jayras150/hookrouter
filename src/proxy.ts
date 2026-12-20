import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextFetchEvent, NextRequest, NextResponse } from "next/server";

const hasClerkKeys =
  !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  !!process.env.CLERK_SECRET_KEY;

const isPublicRoute = createRouteMatcher([
  "/",
  "/pricing",
  "/docs(.*)",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/v1/chat/completions",
  "/api/v1/messages",
  "/api/v1/embeddings",
  "/api/v1/models",
  "/api/v1/health",
  "/api/webhooks(.*)",
  "/api/v1/webhooks(.*)",
  "/api/health(.*)",
]);

const isAdminRoute = createRouteMatcher(["/admin(.*)"]);

const protectedProxy = clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    const session = await auth.protect();

    const role = (
      session.sessionClaims as { metadata?: { role?: string } }
    )?.metadata?.role;

    if (isAdminRoute(req) && role !== "ADMIN") {
      return Response.redirect(new URL("/dashboard", req.url));
    }
  }
});

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  // Mode tanpa kunci Clerk (mis. health check / smoke test): lewati proteksi
  // agar halaman publik tetap bisa dibuka. Dashboard butuh kunci Clerk.
  if (!hasClerkKeys) {
    return NextResponse.next();
  }
  return protectedProxy(req, event);
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};