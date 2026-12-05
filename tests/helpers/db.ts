import { PrismaClient } from "@prisma/client";

const TEST_DB_URL =
  process.env.DATABASE_URL_TEST ??
  "postgresql://roomkeep:roomkeep_test_password@127.0.0.1:5433/roomkeep_test?schema=public";

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = TEST_DB_URL;
}

export const testDb = new PrismaClient({
  datasources: {
    db: { url: TEST_DB_URL },
  },
});
