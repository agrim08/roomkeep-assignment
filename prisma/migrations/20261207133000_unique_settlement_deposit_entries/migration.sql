-- Prevent duplicate checkout refund, deduction, or dues-adjustment entries for the same stay.
CREATE UNIQUE INDEX "DepositEntry_stay_refund_unique"
  ON "DepositEntry"("stayId")
  WHERE "type" = 'REFUNDED';

CREATE UNIQUE INDEX "DepositEntry_stay_deducted_unique"
  ON "DepositEntry"("stayId")
  WHERE "type" = 'DEDUCTED';

CREATE UNIQUE INDEX "DepositEntry_stay_adjusted_unique"
  ON "DepositEntry"("stayId")
  WHERE "type" = 'ADJUSTED_TO_DUES';
