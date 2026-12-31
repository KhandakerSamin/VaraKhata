import { NextResponse } from "next/server";
import { dbEnabled } from "@/lib/db";
import { demoResponse, errorResponse, publicRateOk, tooMany } from "@/lib/server/http";
import { publicTrxSubmit } from "@/lib/server/workspace";

export const dynamic = "force-dynamic";

/** POST { code, phone, amount, trxId } — resident TrxID, manager approves. */
export async function POST(req: Request) {
  if (!dbEnabled) return demoResponse();
  if (!publicRateOk(req, "trxid", 10)) return tooMany();
  try {
    const body = await req.json().catch(() => null);
    if (!body?.code || !body?.phone || !body?.trxId?.trim() || !(Number(body.amount) > 0))
      return NextResponse.json(
        { error: "Building code, phone, amount and TrxID are required." }, { status: 400 });
    const data = await publicTrxSubmit({
      code: String(body.code), phone: String(body.phone),
      amount: Number(body.amount), trxId: String(body.trxId),
      method: body.method ? String(body.method) : undefined,
    });
    return NextResponse.json(data, { status: data.result === "ok" ? 201 : 409 });
  } catch (e) { return errorResponse(e); }
}
