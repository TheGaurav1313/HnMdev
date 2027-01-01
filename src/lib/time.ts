/** Campus clock. Everything is worked out in India time, whatever the phone is set to. */
import { DAYS, MEALS, type DayKey, type Dish, type Hours, type MealKey, type MealTimes, type Menu } from "./types.ts";

const IST_MS = 330 * 60_000;
const DAY_MS = 86_400_000;

export interface Clock { date: string; day: DayKey; minutes: number; seconds: number }

export function campusClock(now: number): Clock {
  const d = new Date(now + IST_MS);
  return {
    date: d.toISOString().slice(0, 10),
    day: DAYS[(d.getUTCDay() + 6) % 7],
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
    seconds: d.getUTCSeconds(),
  };
}

export const shiftDate = (date: string, days: number) =>
  new Date(Date.parse(date + "T00:00:00Z") + days * DAY_MS).toISOString().slice(0, 10);
export const dayOf = (date: string): DayKey => DAYS[(new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7];
export const formatDate = (date: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-IN", { ...opts, timeZone: "UTC" });

/** The menu covering a date. If two overlap, the one that started later wins. */
export function menuFor(menus: Menu[], date: string): Menu | null {
  let best: Menu | null = null;
  for (const m of menus) if (m.from <= date && date <= m.to && (!best || m.from >= best.from)) best = m;
  return best;
}

export interface MealStatus {
  live: boolean;
  meal: MealKey;
  date: string;
  tomorrow: boolean;
  secondsLeft: number;
  menu: Menu | null;
  dishes: Dish[];
}

export function mealStatus(now: number, times: MealTimes, menus: Menu[]): MealStatus {
  const c = campusClock(now);
  const sec = c.minutes * 60 + c.seconds;
  const make = (meal: MealKey, live: boolean, tomorrow: boolean): MealStatus => {
    const date = tomorrow ? shiftDate(c.date, 1) : c.date;
    const menu = menuFor(menus, date);
    const target = (live ? times[meal].end : times[meal].start) * 60 + (tomorrow ? 86_400 : 0);
    return { live, meal, date, tomorrow, secondsLeft: target - sec, menu, dishes: menu?.days[dayOf(date)]?.[meal] ?? [] };
  };
  for (const k of MEALS) if (c.minutes >= times[k].start && c.minutes < times[k].end) return make(k, true, false);
  for (const k of MEALS) if (times[k].start > c.minutes) return make(k, false, false);
  return make(MEALS[0], false, true);
}

export function isOpen(hours: Hours | "always", minutes: number): boolean {
  if (hours === "always") return true;
  const { start, end } = hours;
  return start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end;
}

export function formatTime(min: number): string {
  if (min === 0) return "midnight";
  if (min === 720) return "noon";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "am" : "pm"}`;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(1, Math.ceil(seconds / 60));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? (m ? `${h} hr ${m} min` : `${h} hr`) : `${m} min`;
}

/** Digits for tel: and wa.me links. Ten-digit numbers are treated as Indian. */
export function phoneDigits(raw: string): string {
  const d = raw.replace(/\D/g, "").replace(/^0+/, "");
  return d.length === 10 ? "91" + d : d;
}
export function telLink(raw: string): string {
  const d = raw.replace(/\D/g, "");
  return d.length < 10 ? `tel:${d}` : `tel:+${phoneDigits(raw)}`;
}
