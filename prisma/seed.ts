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
  console.log(`Demo broker ${demoPhone} / ${demoPassword} — Haji Villa seeded.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
