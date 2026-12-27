import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/clerk-config";

const isPublicRoute = createRouteMatcher([
  "/",
  "/pricing",
  "/status(.*)",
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
  "/api/system/status",
]);

// Export langsung hasil clerkMiddleware agar Next.js dan Clerk dapat mendeteksi
// middleware pada runtime. Dashboard/API privat diproteksi; route publik dilewati.
export default clerkMiddleware(async (auth, req) => {
  if (isClerkConfigured && !isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};