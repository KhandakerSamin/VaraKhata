import { handlers } from "@/auth";
import { dbEnabled } from "@/lib/db";
import { NextResponse } from "next/server";

/**
 * Demo mode (no DATABASE_URL): answer politely instead of erroring, so the
 * preview login page keeps working. Real Auth.js handlers take over as
 * soon as the database is connected.
 */
const demo = () =>
  NextResponse.json(
    { demo: true, message: "Demo mode — database not connected yet." },
    { status: 200 },
  );

export const GET = dbEnabled ? handlers.GET : demo;
export const POST = dbEnabled ? handlers.POST : demo;
