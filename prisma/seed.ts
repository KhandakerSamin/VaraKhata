/**
 * Seed: super admin + demo broker/building mirroring the in-app sample.
 * Run after `npm run db:push`:
 *   SEED_ADMIN_PHONE=01XXXXXXXXX SEED_ADMIN_PASSWORD=... npm run db:seed
 * Idempotent — safe to run twice.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const adminPhone = process.env.SEED_ADMIN_PHONE;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminPhone && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await db.user.upsert({
      where: { phone: adminPhone },
      update: { role: "SUPER_ADMIN", passwordHash },
      create: {
        name: "Super Admin",
        phone: adminPhone,
        role: "SUPER_ADMIN",
        passwordHash,
      },
    });
    console.log("Super admin ready:", adminPhone);
  } else {
    console.log("SEED_ADMIN_PHONE/PASSWORD not set — skipping super admin.");
  }

  const demoPhone = process.env.SEED_DEMO_PHONE ?? "01700000000";
  const demoPassword = process.env.SEED_DEMO_PASSWORD ?? "demo1234";
  const demoHash = await bcrypt.hash(demoPassword, 10);
  const trialEndsAt = new Date();
  trialEndsAt.setMonth(trialEndsAt.getMonth() + 2);

  const brokerUser = await db.user.upsert({
    where: { phone: demoPhone },
    update: {},
    create: {
      name: "Faisal Rahman",
      phone: demoPhone,
      role: "BROKER",
      passwordHash: demoHash,
      broker: {
        create: {
          name: "Faisal Rahman",
          phone: demoPhone,
          area: "Dattapara",
          status: "TRIAL",
          subscription: {
            create: { status: "TRIAL", pricePerSeat: 5, trialEndsAt },
          },
        },
      },
    },
    include: { broker: true },
  });
  const brokerId = brokerUser.broker!.id;

  const existing = await db.building.findFirst({
    where: { brokerId, name: "Haji Villa" },
  });
  if (existing) {
    await seedFeedSamples(brokerId, existing.id);
    console.log("Demo building already exists — done.");
    return;
  }

  const building = await db.building.create({
    data: {
      brokerId,
      name: "Haji Villa",
      area: "Dattapara",
      advanceMonths: 1,
      utilityMode: "SEPARATE",
      utilityAmount: 250,
      deadlineDay: 12,
      lateFee: 100,
      bkashNumber: demoPhone,
      joinCode: "FAISAL01",
      gender: "male",
    },
  });

  const names = [
    "Rakib Hasan", "Sakib Rahman", "Tanvir Ahmed", "Hasan Ali",
    "Ariful Islam", "Mehedi Hasan", "Naimul Islam", "Shakib Khan",
  ];
  let tenantIdx = 0;
  const month = new Date().toISOString().slice(0, 7);

  for (let floorNo = 1; floorNo <= 6; floorNo++) {
    const floor = await db.floor.create({
      data: { buildingId: building.id, number: floorNo },
    });
    for (let r = 1; r <= 5; r++) {
      const roomRent = 5500;
      const room = await db.room.create({
        data: {
          buildingId: building.id,
          floorId: floor.id,
          number: `${floorNo}0${r}`,
          mode: "SEAT",
          rent: roomRent,
        },
      });
      for (const label of ["A", "B"]) {
        const seatRent = Math.round(roomRent / 2);
        const seat = await db.seat.create({
          data: { roomId: room.id, label, rent: seatRent },
        });
        // Leave a few seats vacant, like the sample data.
        if ((floorNo * 10 + r + label.charCodeAt(0)) % 9 === 0) continue;
        const name = names[tenantIdx % names.length];
        tenantIdx++;
        const phone = `018${String(10000000 + tenantIdx * 137).slice(0, 8)}`;
        const tenant = await db.tenant.create({
          data: {
            name,
            phone,
            fatherName: "Father of " + name.split(" ")[0],
            fatherPhone: "01900000000",
            moveIn: new Date(),
            advancePaid: seatRent,
            status: "ACTIVE",
          },
        });
        await db.seat.update({ where: { id: seat.id }, data: { tenantId: tenant.id } });
        await db.bill.create({
          data: {
            tenantId: tenant.id,
            seatId: seat.id,
            buildingId: building.id,
            month,
            rent: seatRent,
            utility: 250,
          },
        });
      }
    }
  }
  await seedFeedSamples(brokerId, building.id);
  console.log(`Demo broker ${demoPhone} / ${demoPassword} — Haji Villa seeded.`);
}

/** Sample To-Let listings / roommates / announcement / expenses (idempotent). */
async function seedFeedSamples(brokerId: string, buildingId: string) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = db as any;
  if ((await d.listing.count()) === 0) {
    await d.listing.createMany({
      data: [
        { status: "PUBLISHED", posterName: "Shahidul Islam", phone: "01819556677", area: "Changao", type: "SEAT", gender: "MALE", rent: 2600, utility: 200, advanceMonths: 1, availableDate: new Date(), details: "2 seats in one room, attached bath, near DIU gate." },
        { status: "PUBLISHED", posterName: "Fatema Begum", phone: "01725334455", area: "Charabag", type: "SEAT", gender: "FEMALE", rent: 3000, utility: 0, advanceMonths: 1, availableDate: new Date(), details: "Female mess, 3 seats, cooking facility, utility included." },
        { status: "PUBLISHED", posterName: "Abdul Karim", phone: "01914889900", area: "Dattapara", type: "ROOM", gender: "MALE", rent: 6500, utility: 400, advanceMonths: 2, availableDate: new Date(), details: "Whole room for 2-3 students, balcony, 4th floor." },
      ],
    });
  }
  if ((await d.roommateProfile.count()) === 0) {
    await d.roommateProfile.createMany({
      data: [
        { name: "Ariful Hasan", phone: "01711445566", batch: "42", department: "Software Engineering", budget: 3000, area: "Dattapara", smoking: false, sleep: "EARLY", gender: "MALE", sample: true },
        { name: "Sharmin Akter", phone: "01988112244", batch: "43", department: "BBA", budget: 3200, area: "Charabag", smoking: false, sleep: "EARLY", gender: "FEMALE", sample: true },
      ],
    });
  }
  if ((await d.announcement.count({ where: { brokerId } })) === 0) {
    await d.announcement.create({
      data: {
        brokerId, buildingId, title: "Water tank cleaning",
        body: "Water supply will be off on Friday 10 AM – 12 PM for tank cleaning. Please store water in advance.",
      },
    });
  }
  if ((await d.expense.count({ where: { buildingId } })) === 0) {
    await d.expense.createMany({
      data: [
        { buildingId, category: "CLEANING", amount: 4500, date: new Date(), note: "Staircase + common areas, monthly" },
        { buildingId, category: "ELECTRICITY", amount: 3800, date: new Date(), note: "Common meter bill" },
      ],
    });
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
