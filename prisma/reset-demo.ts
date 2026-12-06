/* eslint-disable no-console */
import { execSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Truncating Roomkeep tables...");

  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE
      "AuditLog",
      "ComplaintEvent",
      "Complaint",
      "SettlementLine",
      "Settlement",
      "DepositEntry",
      "PaymentAllocation",
      "Payment",
      "InvoiceLine",
      "Invoice",
      "Stay",
      "Resident",
      "Bed",
      "Room",
      "StaffProperty",
      "User",
      "Property",
      "Organization"
    RESTART IDENTITY CASCADE;
  `);

  console.log("Re-seeding demo data...");
  execSync("pnpm db:seed", { stdio: "inherit" });
}

main()
  .catch((error) => {
    console.error("Reset demo failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
