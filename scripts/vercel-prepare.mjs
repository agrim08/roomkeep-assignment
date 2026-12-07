/* eslint-disable no-console */
import { execSync } from "node:child_process";

const shouldPrepareDb = process.env.VERCEL === "1" || process.env.AUTO_SEED_ON_BUILD === "true";

if (!shouldPrepareDb || !process.env.DATABASE_URL) {
  console.log("[vercel-prepare] Skipping DB migrate & seed (not a deployment build).");
  process.exit(0);
}

const env = { ...process.env };
if (env.DATABASE_URL.includes("-pooler") && !env.PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK) {
  env.PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK = "1";
}

console.log("[vercel-prepare] Running prisma migrate deploy...");
execSync("pnpm exec prisma migrate deploy", { stdio: "inherit", env });

console.log("[vercel-prepare] Running idempotent demo seed...");
execSync("pnpm exec tsx prisma/seed.ts", { stdio: "inherit", env });
