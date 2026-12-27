import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { isClerkConfigured } from "@/lib/clerk-config";
import { CookieConsent } from "@/components/cookie-consent";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "HookRouter — AI Gateway",
    template: "%s · HookRouter",
  },
  description:
    "Platform SaaS AI API Gateway: akses model AI via satu API key, dengan proxy pool aman dan billing pay-as-you-go.",
  icons: {
    icon: [
      { url: "/favicon/favicon.ico" },
      { url: "/favicon/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/favicon/apple-touch-icon.png",
    other: [
      { rel: "manifest", url: "/favicon/site.webmanifest" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const content = (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      {children}
      <Toaster richColors position="top-right" />
      <CookieConsent />
    </ThemeProvider>
  );

  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        {isClerkConfigured ? (
          <ClerkProvider
            appearance={{
              variables: {
                colorBackground: "#09090b",
                colorForeground: "#fafafa",
                colorMutedForeground: "#a1a1aa",
                colorPrimary: "#fafafa",
                colorPrimaryForeground: "#09090b",
                colorInput: "#18181b",
                colorInputForeground: "#fafafa",
                colorBorder: "rgba(255,255,255,0.14)",
                colorNeutral: "#fafafa",
                borderRadius: "0.75rem",
              },
              elements: {
                card: "bg-[#09090b] border border-white/10 shadow-2xl",
                headerTitle: "text-white",
                headerSubtitle: "text-zinc-400",
                socialButtonsBlockButton:
                  "bg-zinc-900 border-white/10 text-white hover:bg-zinc-800",
                socialButtonsBlockButtonText: "text-white",
                dividerLine: "bg-white/10",
                dividerText: "text-zinc-400",
                formFieldLabel: "text-zinc-200",
                formFieldInput:
                  "bg-zinc-900 border-white/10 text-white placeholder:text-zinc-500",
                footer: "bg-zinc-950/60 border-t border-white/10",
                footerActionText: "text-zinc-400",
                footerActionLink: "text-white hover:text-zinc-300",
              },
            }}
          >
            {content}
          </ClerkProvider>
        ) : (
          content
        )}
      </body>
    </html>
  );
}