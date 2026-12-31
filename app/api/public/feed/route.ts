import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/db";
import { demoResponse, errorResponse, publicRateOk, tooMany } from "@/lib/server/http";
import { publicFeed } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/** GET — public To-Let feed from DB: vacant/freeing seats + published listings. */
export async function GET(req: Request) {
  if (!dbEnabled) return demoResponse();
  if (!publicRateOk(req, "feed", 60)) return tooMany();
  try {
    return NextResponse.json(await publicFeed());
  } catch (e) { return errorResponse(e); }
}
