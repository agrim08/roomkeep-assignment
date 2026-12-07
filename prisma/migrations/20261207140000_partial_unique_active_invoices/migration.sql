-- Allow re-billing a period once an earlier invoice for the same resident/period has been voided.
DROP INDEX IF EXISTS "Invoice_residentId_period_key";

CREATE UNIQUE INDEX "Invoice_active_resident_period_unique"
  ON "Invoice"("residentId", "period")
  WHERE "voidedAt" IS NULL;
