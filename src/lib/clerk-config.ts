const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
const secretKey = process.env.CLERK_SECRET_KEY ?? "";
const isProduction = process.env.NODE_ENV === "production";

const validKeyMode = isProduction
  ? publishableKey.startsWith("pk_live_") && secretKey.startsWith("sk_live_")
  : publishableKey.startsWith("pk_test_") && secretKey.startsWith("sk_test_");

/** Clerk is enabled only when keys match the current environment. */
export const isClerkConfigured =
  publishableKey.length > 0 && secretKey.length > 0 && validKeyMode;

export const clerkConfigurationMessage = isProduction
  ? "Set pk_live_ dan sk_live_ production keys."
  : publishableKey.startsWith("pk_live_") || secretKey.startsWith("sk_live_")
    ? "Production Clerk keys terdeteksi. Gunakan pk_test_ dan sk_test_ untuk localhost."
    : "Gunakan pk_test_ dan sk_test_ Clerk untuk development lokal.";