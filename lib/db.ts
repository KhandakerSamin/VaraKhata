import { PrismaClient } from "@prisma/client";

/**
 * Database switch.
 * - No DATABASE_URL  -> demo/local mode: UI runs on localStorage, API
 *   routes report demo mode, Prisma is never instantiated.
 * - DATABASE_URL set -> real accounts + server data (see docs/SETUP.md).
 */
export const dbEnabled = !!process.env.DATABASE_URL;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createClient(): PrismaClient {
  if (!dbEnabled) {
    // Demo mode: any accidental DB use fails loudly instead of silently.
    return new Proxy({} as PrismaClient, {
      get() {
        throw new Error("Database is not configured (demo mode).");
      },
    });
  }
  return (
    globalForPrisma.prisma ??
    new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    })
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db: any = createClient();

if (dbEnabled && process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
