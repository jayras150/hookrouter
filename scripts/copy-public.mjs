import { cp, mkdir } from "node:fs/promises";

await mkdir(".next/standalone", { recursive: true });
await cp("public", ".next/standalone/public", { recursive: true, force: true });
await mkdir(".next/standalone/.next", { recursive: true });
await cp(".next/static", ".next/standalone/.next/static", { recursive: true, force: true });
console.log("Copied public assets to .next/standalone/public");
console.log("Copied Next static assets to .next/standalone/.next/static");