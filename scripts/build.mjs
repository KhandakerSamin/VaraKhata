import { execSync } from "node:child_process";
const run = (c) => execSync(c, { stdio: "inherit" });
run("npx prisma generate");
if (process.env.DATABASE_URL) {
  run("npx prisma db push --skip-generate");
  try { run("npx tsx prisma/seed.ts"); } catch { console.warn("seed skipped"); }
}
run("npx next build");
