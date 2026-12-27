import { LegalPage } from "@/components/legal-page";

export const metadata = { title: "Cookie Policy" };

export default function CookiePolicyPage() {
  return <LegalPage title="Cookie Policy" intro="HookRouter uses cookies for security, preferences, and optional features that you have consented to." sections={[
    { title: "Essential cookies", paragraphs: ["Essential cookies are required for basic functionality, security, authentication sessions, and abuse prevention. This category of cookies cannot be turned off through the consent banner."] },
    { title: "Optional preferences", paragraphs: ["Optional preference cookies may store experience settings such as display preferences. These cookies are only created after you consent to them."] },
    { title: "Analytics and marketing", paragraphs: ["HookRouter does not currently enable third-party analytics or marketing providers. Analytics and marketing hooks are set up to only activate once that category has been approved. If integrations are added, this policy will be updated."] },
    { title: "Changing your choices", paragraphs: ["You can open the Cookie Settings from the footer at any time to change or withdraw your consent to optional cookies."] },
  ]} />;
}