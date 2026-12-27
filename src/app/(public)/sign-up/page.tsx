import { SignUp } from "@clerk/nextjs";
import {
  clerkConfigurationMessage,
  isClerkConfigured,
} from "@/lib/clerk-config";

export const dynamic = "force-dynamic";

export default function SignUpPage() {
  if (!isClerkConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
        <div className="w-full max-w-md rounded-2xl border bg-card p-6 text-center shadow-lg">
          <h1 className="text-xl font-semibold">Konfigurasi Clerk tidak cocok</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {clerkConfigurationMessage} Ubah <code>.env</code>, lalu restart
            server Next.js.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <SignUp
        routing="hash"
        forceRedirectUrl="/dashboard"
        fallbackRedirectUrl="/dashboard"
        signInForceRedirectUrl="/dashboard"
        signInFallbackRedirectUrl="/dashboard"
        appearance={{
          elements: {
            rootBox: "mx-auto w-full max-w-md",
            card: "shadow-lg rounded-2xl",
          },
        }}
      />
    </div>
  );
}