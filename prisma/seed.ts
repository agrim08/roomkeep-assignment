/* eslint-disable no-console */
import {
  PrismaClient,
  UserRole,
  BedStatus,
  ResidentStatus,
  StayStatus,
  InvoiceLineKind,
  PaymentMethod,
  DepositEntryType,
  ComplaintPriority,
  ComplaintStatus,
  ComplaintEventType,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Password123!";

interface RoomTemplate {
  name: string;
  floor: string;
  type: string;
  monthlyRent: number; // paise
  bedCount: number;
}

const ROOM_TEMPLATES: RoomTemplate[] = [
  { name: "A-101", floor: "1", type: "Twin", monthlyRent: 950000, bedCount: 2 },
  { name: "A-102", floor: "1", type: "Twin", monthlyRent: 950000, bedCount: 2 },
  { name: "A-103", floor: "1", type: "4-Sharing", monthlyRent: 750000, bedCount: 4 },
  { name: "A-104", floor: "1", type: "4-Sharing", monthlyRent: 750000, bedCount: 4 },
  { name: "B-201", floor: "2", type: "Twin", monthlyRent: 950000, bedCount: 2 },
  { name: "B-202", floor: "2", type: "Twin", monthlyRent: 950000, bedCount: 2 },
  { name: "B-203", floor: "2", type: "4-Sharing", monthlyRent: 750000, bedCount: 4 },
  { name: "B-204", floor: "2", type: "4-Sharing", monthlyRent: 750000, bedCount: 4 },
  { name: "C-301", floor: "3", type: "4-Sharing", monthlyRent: 700000, bedCount: 4 },
  { name: "C-302", floor: "3", type: "4-Sharing", monthlyRent: 700000, bedCount: 4 },
  { name: "C-303", floor: "3", type: "4-Sharing", monthlyRent: 700000, bedCount: 4 },
  { name: "C-304", floor: "3", type: "4-Sharing", monthlyRent: 700000, bedCount: 4 },
]; // 4*2 + 8*4 = 40 beds per property

const SUNRISE_RESIDENTS = [
  {
    fullName: "Aarav Sharma",
    phone: "9810112201",
    email: "resident@roomkeep.in",
    emergencyName: "Rajesh Sharma",
    emergencyPhone: "9810112200",
    idType: "PAN",
    idLast4: "4821",
  },
  {
    fullName: "Vihaan Verma",
    phone: "9810112202",
    email: null,
    emergencyName: "Sunita Verma",
    emergencyPhone: "9810112209",
    idType: "PASSPORT",
    idLast4: "9102",
  },
  {
    fullName: "Aditya Nair",
    phone: "9810112203",
    email: null,
    emergencyName: "Mohan Nair",
    emergencyPhone: "9810112210",
    idType: "DL",
    idLast4: "3318",
  },
  {
    fullName: "Rohan Kulkarni",
    phone: "9810112204",
    email: null,
    emergencyName: "Prakash Kulkarni",
    emergencyPhone: "9810112211",
    idType: "PAN",
    idLast4: "7745",
  },
  {
    fullName: "Kabir Malhotra",
    phone: "9810112205",
    email: null,
    emergencyName: "Deepak Malhotra",
    emergencyPhone: "9810112212",
    idType: "PAN",
    idLast4: "1190",
  },
  {
    fullName: "Siddharth Joshi",
    phone: "9810112206",
    email: null,
    emergencyName: "Anil Joshi",
    emergencyPhone: "9810112213",
    idType: "DL",
    idLast4: "5543",
  },
  {
    fullName: "Arjun Reddy",
    phone: "9810112207",
    email: null,
    emergencyName: "Venkat Reddy",
    emergencyPhone: "9810112214",
    idType: "PAN",
    idLast4: "6620",
  },
  {
    fullName: "Karan Mehta",
    phone: "9810112208",
    email: null,
    emergencyName: "Suresh Mehta",
    emergencyPhone: "9810112215",
    idType: "VOTER_ID",
    idLast4: "8831",
  },
  {
    fullName: "Nikhil Tiwari",
    phone: "9810112216",
    email: null,
    emergencyName: "Ramesh Tiwari",
    emergencyPhone: "9810112226",
    idType: "PAN",
    idLast4: "2044",
  },
  {
    fullName: "Pranav Deshmukh",
    phone: "9810112217",
    email: null,
    emergencyName: "Ashok Deshmukh",
    emergencyPhone: "9810112227",
    idType: "DL",
    idLast4: "9912",
  },
  {
    fullName: "Devansh Gupta",
    phone: "9810112218",
    email: null,
    emergencyName: "Manoj Gupta",
    emergencyPhone: "9810112228",
    idType: "PAN",
    idLast4: "3409",
  },
  {
    fullName: "Harsh Vardhan",
    phone: "9810112219",
    email: null,
    emergencyName: "Vinod Vardhan",
    emergencyPhone: "9810112229",
    idType: "PAN",
    idLast4: "6172",
  },
];

const LAKEVIEW_RESIDENTS = [
  {
    fullName: "Ananya Iyer",
    phone: "9820223301",
    email: "ananya.resident@roomkeep.in",
    emergencyName: "Karthik Iyer",
    emergencyPhone: "9820223310",
    idType: "PAN",
    idLast4: "1029",
  },
  {
    fullName: "Diya Chatterjee",
    phone: "9820223302",
    email: null,
    emergencyName: "Subrata Chatterjee",
    emergencyPhone: "9820223311",
    idType: "PASSPORT",
    idLast4: "4481",
  },
  {
    fullName: "Meera Krishnan",
    phone: "9820223303",
    email: null,
    emergencyName: "Lakshmi Krishnan",
    emergencyPhone: "9820223312",
    idType: "PAN",
    idLast4: "7390",
  },
  {
    fullName: "Priya Chauhan",
    phone: "9820223304",
    email: null,
    emergencyName: "Mahendra Chauhan",
    emergencyPhone: "9820223313",
    idType: "DL",
    idLast4: "5814",
  },
  {
    fullName: "Riya Sengupta",
    phone: "9820223305",
    email: null,
    emergencyName: "Amit Sengupta",
    emergencyPhone: "9820223314",
    idType: "PAN",
    idLast4: "2948",
  },
  {
    fullName: "Kavya Menon",
    phone: "9820223306",
    email: null,
    emergencyName: "Sreekumar Menon",
    emergencyPhone: "9820223315",
    idType: "VOTER_ID",
    idLast4: "6637",
  },
  {
    fullName: "Sneha Patil",
    phone: "9820223307",
    email: null,
    emergencyName: "Sanjay Patil",
    emergencyPhone: "9820223316",
    idType: "PAN",
    idLast4: "8152",
  },
  {
    fullName: "Tanvi Bansal",
    phone: "9820223308",
    email: null,
    emergencyName: "Rakesh Bansal",
    emergencyPhone: "9820223317",
    idType: "PAN",
    idLast4: "9043",
  },
];

async function upsertPropertyWithBeds(
  organizationId: string,
  input: { name: string; code: string; address: string }
) {
  const property = await prisma.property.upsert({
    where: { organizationId_code: { organizationId, code: input.code } },
    update: { name: input.name, address: input.address },
    create: {
      organizationId,
      name: input.name,
      code: input.code,
      address: input.address,
      dueDaysAfterPeriodStart: 5,
    },
  });

  const bedIds: { bedId: string; monthlyRent: number; label: string }[] = [];

  for (const tpl of ROOM_TEMPLATES) {
    const room = await prisma.room.upsert({
      where: { propertyId_name: { propertyId: property.id, name: tpl.name } },
      update: { floor: tpl.floor, type: tpl.type, monthlyRent: tpl.monthlyRent },
      create: {
        propertyId: property.id,
        name: tpl.name,
        floor: tpl.floor,
        type: tpl.type,
        monthlyRent: tpl.monthlyRent,
      },
    });

    for (let idx = 1; idx <= tpl.bedCount; idx += 1) {
      const label = String(idx);
      const isBlocked = tpl.name === "C-304" && idx === 4;
      const bed = await prisma.bed.upsert({
        where: { roomId_label: { roomId: room.id, label } },
        update: {},
        create: {
          roomId: room.id,
          propertyId: property.id,
          label,
          status: isBlocked ? BedStatus.BLOCKED : BedStatus.AVAILABLE,
          blockReason: isBlocked ? "Window latch maintenance" : null,
        },
      });
      if (!isBlocked) {
        bedIds.push({
          bedId: bed.id,
          monthlyRent: room.monthlyRent,
          label: `${room.name}/${label}`,
        });
      }
    }
  }

  return { property, availableBeds: bedIds };
}

async function seedPropertyResidentsAndBilling(params: {
  organizationId: string;
  propertyId: string;
  propertyCode: string;
  beds: { bedId: string; monthlyRent: number; label: string }[];
  residents: typeof SUNRISE_RESIDENTS;
  residentUserMap: Map<string, string>;
  recordedById: string;
}) {
  const {
    organizationId,
    propertyId,
    propertyCode,
    beds,
    residents,
    residentUserMap,
    recordedById,
  } = params;

  const period = new Date("2026-12-01T00:00:00.000Z");
  const dueDate = new Date("2026-12-06T00:00:00.000Z");
  const startDate = new Date("2026-12-01T00:00:00.000Z");

  let invIndex = 1;

  for (let i = 0; i < residents.length; i += 1) {
    const r = residents[i];
    const userId = r.email ? (residentUserMap.get(r.email) ?? null) : null;
    const isPending = i === residents.length - 1; // keep last resident as PENDING for demo

    let resident = await prisma.resident.findFirst({
      where: { organizationId, propertyId, phone: r.phone },
    });

    if (!resident) {
      resident = await prisma.resident.create({
        data: {
          organizationId,
          propertyId,
          userId,
          fullName: r.fullName,
          phone: r.phone,
          email: r.email,
          emergencyName: r.emergencyName,
          emergencyPhone: r.emergencyPhone,
          idType: r.idType,
          idLast4: r.idLast4,
          status: isPending ? ResidentStatus.PENDING : ResidentStatus.ACTIVE,
        },
      });
    }

    if (isPending || i >= beds.length) {
      continue;
    }

    const existingStay = await prisma.stay.findFirst({
      where: { residentId: resident.id, status: StayStatus.ACTIVE },
    });

    const bedChoice = beds[i];
    let stay = existingStay;
    if (!stay) {
      const bedTaken = await prisma.stay.findFirst({
        where: { bedId: bedChoice.bedId, status: StayStatus.ACTIVE },
        select: { id: true },
      });
      if (bedTaken) {
        continue;
      }
      stay = await prisma.stay.create({
        data: {
          residentId: resident.id,
          bedId: bedChoice.bedId,
          propertyId,
          startDate,
          monthlyRent: bedChoice.monthlyRent,
          depositAmount: 1000000, // ₹10,000.00
          status: StayStatus.ACTIVE,
        },
      });
    }

    const existingDeposit = await prisma.depositEntry.findFirst({
      where: { stayId: stay.id, type: DepositEntryType.COLLECTED },
    });
    if (!existingDeposit) {
      await prisma.depositEntry.create({
        data: {
          stayId: stay.id,
          type: DepositEntryType.COLLECTED,
          amount: stay.depositAmount,
          method: PaymentMethod.UPI,
          note: "Initial security deposit at check-in",
          createdById: recordedById,
        },
      });
    }

    const invNumber = `INV-${propertyCode}-202612-${String(invIndex).padStart(4, "0")}`;
    invIndex += 1;

    const existingInvoice = await prisma.invoice.findFirst({
      where: { residentId: resident.id, period, voidedAt: null },
    });

    const invoice =
      existingInvoice ??
      (await prisma.invoice.create({
        data: {
          propertyId,
          residentId: resident.id,
          period,
          number: invNumber,
          dueDate,
          lines: {
            create: {
              stayId: stay.id,
              kind: InvoiceLineKind.RENT,
              description: `Monthly rent for Dec 2026 (${bedChoice.label})`,
              amount: stay.monthlyRent,
            },
          },
        },
      }));

    // Seed full payment for first 4 residents, partial payment for next 2
    if (i < 6) {
      const idempotencyKey = `seed-pay-${propertyCode}-${resident.phone}-202612`;
      const existingPayment = await prisma.payment.findUnique({
        where: { idempotencyKey },
      });

      if (!existingPayment) {
        const payAmount = i < 4 ? stay.monthlyRent : Math.floor(stay.monthlyRent / 2);
        const receiptNumber = `RCP-${propertyCode}-202612-${String(i + 1).padStart(4, "0")}`;

        await prisma.payment.create({
          data: {
            propertyId,
            residentId: resident.id,
            amount: payAmount,
            method: i % 2 === 0 ? PaymentMethod.UPI : PaymentMethod.CASH,
            reference: i % 2 === 0 ? `UPI-SEED-${propertyCode}-${i + 1}` : null,
            receivedOn: new Date("2026-12-03T00:00:00.000Z"),
            receiptNumber,
            idempotencyKey,
            requestHash: `seed-hash-${idempotencyKey}`,
            recordedById,
            allocations: {
              create: {
                invoiceId: invoice.id,
                amount: payAmount,
              },
            },
          },
        });
      }
    }
  }
  // Keep invoiceSeq and receiptSeq at least as high as seeded counts so new runs never collide.
  const [propRow, invoiceCount, paymentCount] = await Promise.all([
    prisma.property.findUnique({
      where: { id: propertyId },
      select: { invoiceSeq: true, receiptSeq: true },
    }),
    prisma.invoice.count({ where: { propertyId } }),
    prisma.payment.count({ where: { propertyId } }),
  ]);
  await prisma.property.update({
    where: { id: propertyId },
    data: {
      invoiceSeq: Math.max(propRow?.invoiceSeq ?? 0, invoiceCount),
      receiptSeq: Math.max(propRow?.receiptSeq ?? 0, paymentCount),
    },
  });
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  let org = await prisma.organization.findFirst({
    where: { name: "Roomkeep Hospitality" },
  });
  if (!org) {
    org = await prisma.organization.create({
      data: { name: "Roomkeep Hospitality" },
    });
  }

  const sunrise = await upsertPropertyWithBeds(org.id, {
    name: "Sunrise Boys PG, Noida",
    code: "SBP-NOI",
    address: "B-42, Sector 62, Noida, UP 201309",
  });

  const lakeview = await upsertPropertyWithBeds(org.id, {
    name: "Lakeview Girls Hostel, Greater Noida",
    code: "LGH-GN",
    address: "Plot 18, Knowledge Park II, Greater Noida, UP 201310",
  });

  const staffUsers = [
    { email: "owner@roomkeep.in", name: "Vikramaditya Singh", role: UserRole.OWNER },
    { email: "admin@roomkeep.in", name: "Neha Kapoor", role: UserRole.ADMIN },
    { email: "accountant@roomkeep.in", name: "Raghavendra Rao", role: UserRole.ACCOUNTANT },
    { email: "maintenance@roomkeep.in", name: "Mahesh Yadav", role: UserRole.MAINTENANCE },
  ];

  const userByEmail = new Map<string, string>();

  for (const u of staffUsers) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, passwordHash, isActive: true },
      create: {
        organizationId: org.id,
        email: u.email,
        name: u.name,
        passwordHash,
        role: u.role,
        isActive: true,
      },
    });
    userByEmail.set(u.email, user.id);

    // Scope non-owner staff to Sunrise Boys PG (proves Lakeview isolation)
    if (u.role !== UserRole.OWNER) {
      await prisma.staffProperty.upsert({
        where: {
          userId_propertyId: { userId: user.id, propertyId: sunrise.property.id },
        },
        update: {},
        create: { userId: user.id, propertyId: sunrise.property.id },
      });
    }
  }

  const residentAccounts = [
    { email: "resident@roomkeep.in", name: "Aarav Sharma" },
    { email: "ananya.resident@roomkeep.in", name: "Ananya Iyer" },
  ];

  const residentUserMap = new Map<string, string>();
  for (const r of residentAccounts) {
    const user = await prisma.user.upsert({
      where: { email: r.email },
      update: { name: r.name, role: UserRole.RESIDENT, passwordHash, isActive: true },
      create: {
        organizationId: org.id,
        email: r.email,
        name: r.name,
        passwordHash,
        role: UserRole.RESIDENT,
        isActive: true,
      },
    });
    residentUserMap.set(r.email, user.id);
  }

  const adminId = userByEmail.get("admin@roomkeep.in")!;

  await seedPropertyResidentsAndBilling({
    organizationId: org.id,
    propertyId: sunrise.property.id,
    propertyCode: sunrise.property.code,
    beds: sunrise.availableBeds,
    residents: SUNRISE_RESIDENTS,
    residentUserMap,
    recordedById: adminId,
  });

  await seedPropertyResidentsAndBilling({
    organizationId: org.id,
    propertyId: lakeview.property.id,
    propertyCode: lakeview.property.code,
    beds: lakeview.availableBeds,
    residents: LAKEVIEW_RESIDENTS,
    residentUserMap,
    recordedById: adminId,
  });

  // Seed sample complaints in Sunrise Boys PG (idempotent by title + propertyId)
  const maintenanceId = userByEmail.get("maintenance@roomkeep.in")!;
  const aarav = await prisma.resident.findFirst({
    where: { propertyId: sunrise.property.id, phone: "9810112201" },
    select: { id: true, userId: true },
  });
  const vihaan = await prisma.resident.findFirst({
    where: { propertyId: sunrise.property.id, phone: "9810112202" },
    select: { id: true },
  });

  if (aarav) {
    const existingC1 = await prisma.complaint.findFirst({
      where: { propertyId: sunrise.property.id, title: "Bathroom tap leaking in A-101" },
    });
    if (!existingC1) {
      await prisma.complaint.create({
        data: {
          propertyId: sunrise.property.id,
          residentId: aarav.id,
          category: "Plumbing",
          title: "Bathroom tap leaking in A-101",
          description: "The washbasin tap drips continuously even when turned off tightly.",
          priority: ComplaintPriority.HIGH,
          status: ComplaintStatus.IN_PROGRESS,
          assignedToId: maintenanceId,
          events: {
            create: [
              {
                actorId: aarav.userId ?? adminId,
                type: ComplaintEventType.CREATED,
                toStatus: ComplaintStatus.OPEN,
                note: "Complaint filed by resident",
              },
              {
                actorId: adminId,
                type: ComplaintEventType.ASSIGNED,
                note: "Assigned to Mahesh Yadav",
              },
              {
                actorId: maintenanceId,
                type: ComplaintEventType.STATUS_CHANGED,
                fromStatus: ComplaintStatus.OPEN,
                toStatus: ComplaintStatus.IN_PROGRESS,
                note: "Inspecting washer replacement today",
              },
            ],
          },
        },
      });
    }
  }

  if (vihaan) {
    const existingC2 = await prisma.complaint.findFirst({
      where: { propertyId: sunrise.property.id, title: "Wi-Fi drops on 1st floor" },
    });
    if (!existingC2) {
      await prisma.complaint.create({
        data: {
          propertyId: sunrise.property.id,
          residentId: vihaan.id,
          category: "Wi-Fi",
          title: "Wi-Fi drops on 1st floor",
          description: "Router near A-102 disconnects every evening after 8 PM.",
          priority: ComplaintPriority.MEDIUM,
          status: ComplaintStatus.OPEN,
          events: {
            create: {
              actorId: adminId,
              type: ComplaintEventType.CREATED,
              toStatus: ComplaintStatus.OPEN,
              note: "Logged at reception desk",
            },
          },
        },
      });
    }
  }

  console.log("\n=== Roomkeep Seed Complete ===");
  console.log("Demo password for all accounts:", DEMO_PASSWORD);
  console.log("  OWNER       : owner@roomkeep.in");
  console.log("  ADMIN       : admin@roomkeep.in (scoped to Sunrise Boys PG)");
  console.log("  ACCOUNTANT  : accountant@roomkeep.in (scoped to Sunrise Boys PG)");
  console.log("  MAINTENANCE : maintenance@roomkeep.in (scoped to Sunrise Boys PG)");
  console.log("  RESIDENT    : resident@roomkeep.in (Aarav Sharma)");
  console.log("  RESIDENT 2  : ananya.resident@roomkeep.in (Ananya Iyer)");
  console.log("==============================\n");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
