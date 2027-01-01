export type MealKey = "breakfast" | "lunch" | "snacks" | "dinner";
export type DayKey = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

export interface Dish { name: string; veg: boolean }
export type DayMenu = Record<MealKey, Dish[]>;

/** One menu, valid from `from` to `to` inclusive (YYYY-MM-DD). */
export interface Menu {
  title: string;
  from: string;
  to: string;
  always: Record<MealKey, string[]>;
  days: Partial<Record<DayKey, DayMenu>>;
}

/** Minutes since midnight. An `end` at or before `start` runs past midnight. */
export interface Hours { start: number; end: number }
export interface Shop { name: string; hours: Hours | "always" | null; phone: string; whatsapp: string; notes: string }
export interface Contact { group: string; name: string; role: string; phone: string; whatsapp: string; pinned: boolean }
export interface Rule { topic: string; text: string; updated: string }
export interface HostelPOC { name: string; rollNo: string; contactNo: string; hostel: string; responsibility: string }
export interface DoctorContact { name: string; designation: string; phone: string; day: string; time: string }
export interface WevolveMember { name: string; designation: string; section: string; phone: string; email: string }
export type MealTimes = Record<MealKey, Hours>;

export interface Content {
  menus: Menu[];
  shops: Shop[];
  contacts: Contact[];
  rules: Rule[];
  mealTimes: MealTimes;
  pocs: HostelPOC[];
  issuesResolved: number | null;
  doctors: DoctorContact[];
  wevolve: WevolveMember[];
}

export type Rows = string[][];
export const MEALS: MealKey[] = ["breakfast", "lunch", "snacks", "dinner"];
export const DAYS: DayKey[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
