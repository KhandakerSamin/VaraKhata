import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/db";
import { demoResponse, errorResponse, publicRateOk, tooMany } from "@/lib/server/http";
import { publicBuilding, publicJoin } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/** GET — public building by join code (vacant seats only, no resident data). */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!dbEnabled) return demoResponse();
  if (!publicRateOk(req, "building")) return tooMany();
  try {
    const { code } = await params;
    const data = await publicBuilding(decodeURIComponent(code));
    if (!data) return NextResponse.json({ error: "Building not found." }, { status: 404 });
    return NextResponse.json(data);
  } catch (e) { return errorResponse(e); }
}

/** POST { seatId, submission } — resident join request, manager approves. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  if (!dbEnabled) return demoResponse();
  if (!publicRateOk(req, "join", 10)) return tooMany();
  try {
    const { code } = await params;
    const body = await req.json().catch(() => null);
    const sub = body?.submission ?? {};
    if (!body?.seatId || !sub.name?.trim() || !sub.phone?.trim() || !sub.fatherName?.trim() || !sub.fatherPhone?.trim())
      return NextResponse.json({ error: "Name, phone, father's name and father's phone are required." }, { status: 400 });
    const { result } = await publicJoin(decodeURIComponent(code), body.seatId, sub);
    return NextResponse.json({ result }, { status: result === "ok" ? 201 : 409 });
  } catch (e) { return errorResponse(e); }
}
