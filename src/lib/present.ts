const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function monthYear(year: number | null | undefined, month: number | null | undefined): string | null {
  if (year && month && month >= 1 && month <= 12) return `${months[month - 1]} ${year}`;
  if (year) return String(year);
  return null;
}

export function stamp(year: number | null | undefined, month: number | null | undefined): number {
  if (!year) return 0;
  return year * 12 + (month && month >= 1 && month <= 12 ? month : 0);
}
