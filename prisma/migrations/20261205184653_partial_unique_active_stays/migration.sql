-- Enforce at most one ACTIVE stay per bed and per resident at the database level.
CREATE UNIQUE INDEX "Stay_active_bed_unique" ON "Stay"("bedId") WHERE "status" = 'ACTIVE';
CREATE UNIQUE INDEX "Stay_active_resident_unique" ON "Stay"("residentId") WHERE "status" = 'ACTIVE';
