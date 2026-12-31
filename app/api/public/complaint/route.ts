import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/db";
import { demoResponse, errorResponse, publicRateOk, tooMany } from "@/lib/server/http";
import { publicComplaint } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/** POST { code, phone, text } — resident complaint, no login. */
export async function POST(req: Request) {
  if (!dbEnabled) return demoResponse();
  if (!publicRateOk(req, "complaint", 10)) return tooMany();
  try {
    const body = await req.json().catch(() => null);
    if (!body?.code || !body?.phone || !body?.text?.trim())
      return NextResponse.json(
        { error: "Building code, phone and complaint text are required." }, { status: 400 });
    const data = await publicComplaint(String(body.code), String(body.phone), String(body.text));
    return NextResponse.json(data, { status: data.result === "ok" ? 201 : 409 });
  } catch (e) { return errorResponse(e); }
}
