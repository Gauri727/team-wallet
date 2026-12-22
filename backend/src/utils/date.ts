
export function getISTDay(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

export function getISODate(date: Date): string {
  return date.toISOString();
}

export function getISTToday(): string {
  return getISTDay(new Date());
}
