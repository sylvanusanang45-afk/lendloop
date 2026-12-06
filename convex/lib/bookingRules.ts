export function overlaps(
  firstStart: number,
  firstEnd: number,
  secondStart: number,
  secondEnd: number
) {
  return firstStart < secondEnd && firstEnd > secondStart;
}

export function validateDateRange(startDate: number, endDate: number, now = Date.now()) {
  if (!Number.isSafeInteger(startDate) || !Number.isSafeInteger(endDate)) {
    throw new Error("Please provide valid borrowing dates.");
  }
  if (startDate < now) {
    throw new Error("The borrowing start date cannot be in the past.");
  }
  if (endDate <= startDate) {
    throw new Error("The return date must be after the borrowing start date.");
  }
}
