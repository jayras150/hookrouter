import { cp, mkdir } from "node:fs/promises";

await mkdir(".next/standalone", { recursive: true });
await cp("public", ".next/standalone/public", { recursive: true, force: true });
await mkdir(".next/standalone/.next", { recursive: true });
await cp(".next/static", ".next/standalone/.next/static", { recursive: true, force: true });
console.log("Copied public assets to .next/standalone/public");
console.log("Copied Next static assets to .next/standalone/.next/static");

// Prisma query engine: ensure the engine lands in .next/server/chunks so the
// Vercel (rhel-openssl-3.0.x) runtime can locate it. Tracing via Turbopack does
// not always include it, so copy it explicitly.
const engine = "src/generated/prisma/libquery_engine-rhel-openssl-3.0.x.so.node";
for (const dir of [".next/server/chunks", ".next/standalone/.next/server/chunks"]) {
  await mkdir(dir, { recursive: true });
  await cp(engine, `${dir}/libquery_engine-rhel-openssl-3.0.x.so.node`, { force: true });
}
console.log("Copied Prisma rhel query engine to .next/server/chunks");