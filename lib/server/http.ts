import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { dbEnabled } from "@/lib/db";
import { rateLimit } from "@/lib/api-shape";
import { ApiError, managerFor } from "./workspace";

export const demoResponse = () =>
  NextResponse.json({ demo: true, message: "Demo mode — database not connected." }, { status: 409 });

export async function requireManager() {
  if (!dbEnabled) throw new ApiError(409, "Demo mode — database not connected.");
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) throw new ApiError(401, "Please log in as a manager.");
  if (session?.user?.role !== "BROKER" && session?.user?.role !== "SUPER_ADMIN")
    throw new ApiError(403, "Manager login required.");
  return managerFor(userId);
}

export function errorResponse(e: unknown) {
  if (e instanceof ApiError)
    return NextResponse.json({ error: e.message }, { status: e.status });
  console.error(e);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}

const hits = new Map<string, { count: number; resetAt: number }>();
/** Basic per-IP limit for public resident endpoints. */
export function publicRateOk(req: Request, bucket: string, limit = 30) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return rateLimit(hits, `${bucket}:${ip}`, limit, 60_000);
}
export const tooMany = () =>
  NextResponse.json({ error: "Too many tries. Please wait a minute." }, { status: 429 });

/** Super Admin only (platform owner). Demo mode -> 409 like manager routes. */
export async function requireSuperAdmin() {
  if (!dbEnabled) throw new ApiError(409, "Demo mode — database not connected.");
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) throw new ApiError(401, "Please log in as Super Admin.");
  if (session?.user?.role !== "SUPER_ADMIN")
    throw new ApiError(403, "Super Admin login required.");
  return { userId };
}
