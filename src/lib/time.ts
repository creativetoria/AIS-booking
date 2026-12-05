/** "16:05" -> 965 (minutes after midnight). */
export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/** 965 -> "16:05". */
export function toHHMM(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function isHHMM(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export type EventTimes = {
  start_time: string;
  end_time: string;
  meeting_minutes: number;
  changeover_minutes: number;
};

/** Start times of every meeting slot in the evening, in minutes. */
export function slotStarts(e: EventTimes): number[] {
  const start = toMinutes(e.start_time);
  const end = toMinutes(e.end_time);
  const pitch = e.meeting_minutes + e.changeover_minutes;
  const slots: number[] = [];
  for (let s = start; s + e.meeting_minutes <= end; s += pitch) slots.push(s);
  return slots;
}

/** "Thursday 17 December 2026" from "2026-12-17". */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The school's clock: the teacher's "now / next" view follows Spanish time. */
export const SCHOOL_TIME_ZONE = "Europe/Madrid";

/** The school's date and time right now, as "YYYY-MM-DD HH:MM". */
export function schoolNow(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SCHOOL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

/** A database timestamp shown in Spanish time: "5 Dec 2026, 16:01". */
export function formatStamp(value: unknown): string {
  const d =
    value instanceof Date ? value : new Date(String(value).replace(" ", "T") + (/[zZ+]/.test(String(value)) ? "" : "Z"));
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    timeZone: SCHOOL_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
