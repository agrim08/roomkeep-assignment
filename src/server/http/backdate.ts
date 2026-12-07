import { UserRole } from "@prisma/client";
import { addDays, todayIST } from "@/lib/dates";
import { MAX_BACKDATE_DAYS, MAX_BACKDATE_GRACE_DAYS } from "@/schemas/common";
import { ERROR_CODES } from "./error-codes";
import { ForbiddenError, UnprocessableError } from "./errors";

export function assertBackdateAuthorized(params: {
  dateStr: string;
  userRole?: UserRole;
  fieldLabel: string;
  allowFuture?: boolean;
}) {
  const { dateStr, userRole, fieldLabel, allowFuture = false } = params;
  const today = todayIST();

  if (!allowFuture && dateStr > today) {
    throw new UnprocessableError(
      ERROR_CODES.VALIDATION_ERROR,
      `${fieldLabel} cannot be in the future.`
    );
  }

  const maxBackdateCutoff = addDays(today, -MAX_BACKDATE_DAYS);
  if (dateStr < maxBackdateCutoff) {
    throw new UnprocessableError(
      ERROR_CODES.VALIDATION_ERROR,
      `${fieldLabel} cannot be backdated more than ${MAX_BACKDATE_DAYS} days.`
    );
  }

  const graceCutoff = addDays(today, -MAX_BACKDATE_GRACE_DAYS);
  if (userRole && userRole !== UserRole.OWNER && dateStr < graceCutoff) {
    throw new ForbiddenError(
      `${fieldLabel} cannot be backdated more than ${MAX_BACKDATE_GRACE_DAYS} days without Owner authorization.`
    );
  }
}
