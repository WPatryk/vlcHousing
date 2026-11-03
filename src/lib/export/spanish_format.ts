const SPANISH = "es-ES";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function formatEuroEs(amount: number): string {
  return new Intl.NumberFormat(SPANISH, { style: "currency", currency: "EUR" }).format(amount);
}

export function formatNumberEs(value: number): string {
  return new Intl.NumberFormat(SPANISH).format(value);
}

/** A calendar date (YYYY-MM-DD) as dd/mm/yyyy without moving it to another day; any other text is printed as given. */
export function formatDateEs(date: string): string {
  const day = new Date(`${date}T00:00:00Z`);
  const isCalendarDate = ISO_DATE.test(date) && !Number.isNaN(day.getTime());
  return isCalendarDate ? new Intl.DateTimeFormat(SPANISH, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(day) : date;
}
