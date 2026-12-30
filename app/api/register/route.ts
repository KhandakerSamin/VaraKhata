import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db, dbEnabled } from "@/lib/db";

/**
 * POST /api/register
 * Body: { name, identifier (phone or email), password, role: "BROKER"|"TENANT", area? }
 * Creates the User; managers also get a Manager profile + TRIAL subscription
 * (BDT 5/seat, 2-month pilot). Demo mode returns { demo: true }.
 */
export async function POST(req: Request) {
  if (!dbEnabled) {
    return NextResponse.json({
      demo: true,
      message: "Demo mode — account will be created once the database is connected.",
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const identifier = String(body.identifier ?? "").trim();
  const password = String(body.password ?? "");
  const role = body.role === "BROKER" ? "BROKER" : "TENANT";
  const area = typeof body.area === "string" ? body.area.trim() : undefined;

  if (!name || !identifier || password.length < 6) {
    return NextResponse.json(
      { error: "Name, phone/email and a password of 6+ characters are required." },
      { status: 400 },
    );
  }
  const isEmail = identifier.includes("@");
  if (!isEmail && !/^01[3-9]\d{8}$/.test(identifier)) {
    return NextResponse.json(
      { error: "Enter a valid Bangladeshi mobile number (01XXXXXXXXX) or an email." },
      { status: 400 },
    );
  }

  const existing = await db.user.findFirst({
    where: isEmail ? { email: identifier.toLowerCase() } : { phone: identifier },
    select: { id: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this phone/email already exists. Please log in." },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const trialEndsAt = new Date();
  trialEndsAt.setMonth(trialEndsAt.getMonth() + 2);

  const user = await db.user.create({
    data: {
      name,
      email: isEmail ? identifier.toLowerCase() : null,
      phone: isEmail ? null : identifier,
      passwordHash,
      role,
      ...(role === "BROKER"
        ? {
            broker: {
              create: {
                name,
                phone: isEmail ? "" : identifier,
                area: area || null,
                status: "TRIAL",
                subscription: {
                  create: { status: "TRIAL", pricePerSeat: 5, trialEndsAt },
                },
              },
            },
          }
        : {}),
    },
    select: { id: true, name: true, email: true, phone: true, role: true },
  });

  return NextResponse.json({ user }, { status: 201 });
}
