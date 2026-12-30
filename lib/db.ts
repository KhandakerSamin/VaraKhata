import { PrismaClient } from "@prisma/client";

/**
 * Database switch.
 * - No DATABASE_URL  -> demo/local mode: UI runs on localStorage, auth API
 *   reports demo mode, nothing here is touched.
 * - DATABASE_URL set -> real accounts + server data (see docs/SETUP.md).
 */
export const dbEnabled = !!process.env.DATABASE_URL;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
