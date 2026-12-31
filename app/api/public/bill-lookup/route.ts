import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/db";
import { demoResponse, errorResponse, publicRateOk, tooMany } from "@/lib/server/http";
import { publicBillLookup } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/** POST { code, phone } — returning resident sees own bill, no password. */
export async function POST(req: Request) {
  if (!dbEnabled) return demoResponse();
  if (!publicRateOk(req, "bill", 15)) return tooMany();
  try {
    const body = await req.json().catch(() => null);
    if (!body?.code || !body?.phone)
      return NextResponse.json({ error: "Building code and phone are required." }, { status: 400 });
    const data = await publicBillLookup(String(body.code), String(body.phone));
    if (!data) return NextResponse.json({ error: "Building not found." }, { status: 404 });
    return NextResponse.json(data);
  } catch (e) { return errorResponse(e); }
}
