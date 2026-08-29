export function dateInZone(now: Date, timeZone: string): string {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return fmt.format(now);
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d) + days * 86_400_000;
  const next = new Date(utc);
  const yyyy = next.getUTCFullYear();
  const mm = String(next.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(next.getUTCDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function dayIndex(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d);
  return Math.floor(utc / 86_400_000);
}

export function nextStreak(
  lastPlayedDate: string | null,
  today: string,
  current: number,
): { streak: number; alreadyPlayedToday: boolean } {
  if (lastPlayedDate === today) {
    return { streak: current, alreadyPlayedToday: true };
  }
  if (lastPlayedDate === addDaysIso(today, -1)) {
    return { streak: current + 1, alreadyPlayedToday: false };
  }
  return { streak: 1, alreadyPlayedToday: false };
}
