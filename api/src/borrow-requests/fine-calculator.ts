export const DEFAULT_FINE_RATE_PER_DAY = 1.5;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toUtcDayTimestamp(input: Date | string): number {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date passed to calculateFine: ${String(input)}`);
  }
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * Computes the overdue fine for a returned book based on whole calendar days past dueDate.
 */
export function calculateFine(
  dueDate: Date | string,
  returnDate: Date | string,
  ratePerDay: number = DEFAULT_FINE_RATE_PER_DAY,
): number {
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0) {
    throw new Error('ratePerDay must be a non-negative finite number');
  }

  const dueDay = toUtcDayTimestamp(dueDate);
  const returnDay = toUtcDayTimestamp(returnDate);
  const overdueDays = Math.floor((returnDay - dueDay) / MS_PER_DAY);

  if (overdueDays <= 0) {
    return 0;
  }

  return Math.round(overdueDays * ratePerDay * 100) / 100;
}
