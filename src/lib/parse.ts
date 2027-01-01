/**
 * Turns spreadsheet rows into app content. The same code reads the Excel
 * workbook at build time and the live Google Sheet in the browser.
 *
 * Parsers throw a readable Error when a tab can't be used, so callers can
 * keep the last good copy instead of showing half a menu.
 */
import {
  DAYS, MEALS, cap,
  type Contact, type DayKey, type DayMenu, type Dish, type Hours, type MealKey,
  type MealTimes, type Menu, type Rows, type Rule, type Shop, type HostelPOC, type DoctorContact, type WevolveMember,
} from "./types.ts";

export function parseCSV(text: string): Rows {
  const rows: Rows = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (c !== "\r") field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

/* ---------- Dishes ---------- */

const MEAT = /\b(eggs?|chicken|mutton|fish|prawns?|rogan ?josh)\b/i;
/** Usually egg or meat, unless the name also says paneer, soya and so on. */
const USUALLY_NON_VEG = /\b(omm?ell?ett?es?|omlett?es?|bhurj(?:i|ee|y)|french toast|keema)\b/i;
const VEG_VERSION = /\b(paneer|soya|tofu|veg|eggless)\b/i;
const isVeg = (part: string) => !MEAT.test(part) && (!USUALLY_NON_VEG.test(part) || VEG_VERSION.test(part));

export function parseDish(raw: string): Dish | null {
  const mark = raw.match(/\(\s*(nv|non[- ]?veg|v|veg)\s*\)/i);
  const name = raw.replace(mark?.[0] ?? "", "").replace(/\s+/g, " ").replace(/\s*\/\s*/g, " / ").trim();
  if (!name) return null;
  if (mark) return { name, veg: /^v/i.test(mark[1]) };
  // A choice such as "Veg Biryani / Chicken Biryani" is only veg if every option is.
  return { name, veg: name.split("/").every(isVeg) };
}

const splitCell = (cell: string) => cell.split(/\n|,/).map((s) => s.trim()).filter(Boolean);
const parseDishes = (cell: string) => splitCell(cell).map(parseDish).filter((d): d is Dish => d !== null);

/* ---------- Menu ---------- */

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const monthIndex = (s: string | undefined) => (s ? MONTHS.indexOf(s.slice(0, 3).toLowerCase()) : -1);
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

function iso(y: number, m: number, d: number): string {
  const date = new Date(Date.UTC(y, m, d));
  if (date.getUTCMonth() !== m || date.getUTCDate() !== d) throw new Error(`${d} ${cap(MONTHS[m])} ${y} is not a real date`);
  return date.toISOString().slice(0, 10);
}

/** Reads the dates a menu covers from its title. */
export function parseMenuDates(title: string): { from: string; to: string } {
  const t = title.toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, "$1").replace(/[–—]/g, "-");
  const sep = "\\s*(?:-|to|till|until)\\s*";

  // 1-15 January 2027 · 25 Dec 2026 to 5 Jan 2027
  let m = t.match(new RegExp(`(\\d{1,2})\\s*(?:${MONTH}\\s*,?\\s*(\\d{4})?)?${sep}(\\d{1,2})\\s*${MONTH}\\s*,?\\s*(\\d{4})`));
  let range: { from: string; to: string } | null = null;
  if (m) {
    const endM = monthIndex(m[5]);
    const startM = m[2] ? monthIndex(m[2]) : endM;
    const endY = Number(m[6]);
    const startY = m[3] ? Number(m[3]) : startM > endM ? endY - 1 : endY;
    range = { from: iso(startY, startM, Number(m[1])), to: iso(endY, endM, Number(m[4])) };
  } else if ((m = t.match(new RegExp(`${MONTH}\\s*(\\d{1,2})${sep}(\\d{1,2})\\s*,?\\s*(\\d{4})`)))) {
    // January 1-15, 2027
    const mo = monthIndex(m[1]);
    range = { from: iso(Number(m[4]), mo, Number(m[2])), to: iso(Number(m[4]), mo, Number(m[3])) };
  } else if ((m = t.match(new RegExp(`^\\D*?\\b${MONTH}\\s*,?\\s*(\\d{4})`)))) {
    // December 2026
    const mo = monthIndex(m[1]);
    const y = Number(m[2]);
    range = { from: iso(y, mo, 1), to: iso(y, mo, new Date(Date.UTC(y, mo + 1, 0)).getUTCDate()) };
  }
  if (!range) throw new Error(`Can't read the dates in the menu title "${title}". Use "Mess Menu for 1-15 January 2027".`);
  if (range.to < range.from) throw new Error(`The menu title "${title}" ends before it starts`);
  return range;
}

const mealOf = (cell: string): MealKey | undefined => {
  const s = cell.trim().toLowerCase();
  return MEALS.find((k) => s.startsWith(k)) ?? (/^(evening\s+)?snack/.test(s) ? "snacks" : undefined);
};
const emptyMeals = <T,>(make: () => T) => Object.fromEntries(MEALS.map((k) => [k, make()])) as Record<MealKey, T>;

/** Reads the mess's own layout. Several menus can sit one below another. */
export function parseMenus(rows: Rows): Menu[] {
  const menus: Menu[] = [];
  let menu: Menu | null = null;
  let columns: Partial<Record<MealKey, number>> | null = null;
  let dayCol = 0;
  let day: DayMenu | null = null;

  for (const row of rows) {
    const cells = row.map((c) => c.trim());
    const filled = cells.filter(Boolean);
    if (!filled.length) continue;

    if (/\bmenu\b/i.test(filled[0]) && !cells.some((c) => /^days?$/i.test(c))) {
      menu = { title: filled[0].replace(/\s+/g, " "), ...parseMenuDates(filled[0]), always: emptyMeals(() => []), days: {} };
      menus.push(menu);
      columns = null; day = null;
      continue;
    }
    if (cells.some((c) => /^days?$/i.test(c)) && cells.some(mealOf)) {
      if (!menu) throw new Error('The menu needs a title row above it, such as "Mess Menu for December 2026"');
      dayCol = cells.findIndex((c) => /^days?$/i.test(c));
      columns = {};
      day = null;
      cells.forEach((c, i) => {
        const meal = mealOf(c);
        if (!meal) return;
        columns![meal] = i;
        const extra = c.match(/\(\s*includ(?:ing|es?)\s+([^)]+)\)/i)?.[1];
        if (extra) menu!.always[meal] = extra.split(/,|&|\band\b|\n/i).map((s) => cap(s.trim())).filter(Boolean);
      });
      continue;
    }
    if (!menu || !columns) continue;

    const label = cells[dayCol]?.toLowerCase() ?? "";
    if (label) {
      const key: DayKey | undefined = label.length >= 3 ? DAYS.find((d) => d.startsWith(label.slice(0, 3))) : undefined;
      if (!key) { day = null; continue; } // a footnote, not a day
      day = emptyMeals(() => []);
      menu.days[key] = day;
    }
    if (!day) continue;
    // Rows without a day belong to the day above: some files use one row per dish.
    for (const meal of MEALS) {
      const col = columns[meal];
      if (col !== undefined) day[meal].push(...parseDishes(cells[col] ?? ""));
    }
  }

  if (!menus.length) throw new Error('No menu found. The first row should be a title such as "Mess Menu for December 2026"');
  for (const m of menus) if (!Object.keys(m.days).length) throw new Error(`"${m.title}" has no days under it`);
  return menus;
}

/** Parse the previous and upcoming menu tabs. The upcoming tab's I2 cell is
 * the effective date; it overrides the calendar-month boundary in both menus. */
export function parseMenuPair(previousRows: Rows, nextRows: Rows): Menu[] {
  const previous = parseMenus(previousRows);
  const next = parseMenus(nextRows);
  const rawDate = nextRows[1]?.[8]?.trim() ?? ""; // I2: Date of implementation
  const implementation = parseImplementationDate(rawDate, next[0].from, next[0].to);
  if (!implementation) throw new Error(`Can't read the implementation date in cell I2: "${rawDate}"`);
  if (previous.length !== 1 || next.length !== 1) throw new Error("Each menu tab must contain exactly one monthly menu.");
  if (implementation < next[0].from || implementation > next[0].to) {
    throw new Error(`Implementation date ${implementation} falls outside ${next[0].title}.`);
  }
  previous[0].to = shiftISO(implementation, -1);
  next[0].from = implementation;
  return [...previous, ...next];
}

function parseImplementationDate(raw: string, monthStart: string, monthEnd: string): string | null {
  if (!raw) return null;
  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) return iso(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
  const numeric = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (numeric) {
    const a = Number(numeric[1]), b = Number(numeric[2]), y = Number(numeric[3]);
    const candidates = [() => iso(y, b - 1, a), () => iso(y, a - 1, b)].flatMap((make) => { try { return [make()]; } catch { return []; } });
    return candidates.find((d) => d >= monthStart && d <= monthEnd) ?? candidates[0] ?? null;
  }
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}
const shiftISO = (date: string, days: number) => new Date(Date.parse(date + "T00:00:00Z") + days * 86_400_000).toISOString().slice(0, 10);

/** Things worth a second look that don't stop the menu being used. */
export function menuWarnings(menus: Menu[]): string[] {
  return menus.flatMap((m) => DAYS.flatMap((d) => {
    const day = m.days[d];
    if (!day) return [`${m.title}: ${cap(d)} is missing`];
    return MEALS.filter((k) => !day[k].length).map((k) => `${m.title}: ${cap(d)} ${k} is empty`);
  }));
}

/* ---------- Simple tables ---------- */

function table(rows: Rows, tab: string, required: string): Record<string, string>[] {
  const at = rows.findIndex((r) => r.some((c) => c.trim().toLowerCase() === required));
  if (at < 0) throw new Error(`The ${tab} tab needs a "${cap(required)}" column`);
  const heads = rows[at].map((h) => h.trim().toLowerCase());
  return rows.slice(at + 1)
    .filter((r) => r.some((c) => c.trim()))
    .map((r) => Object.fromEntries(heads.map((h, i) => [h, (r[i] ?? "").trim()])));
}

export function parseTime(raw: string): number | null {
  const m = raw.trim().match(/^(\d{1,2})(?:[:.](\d{2}))?(?::\d{2})?\s*(am|pm)?$/i);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (/pm/i.test(m[3]) ? 12 : 0);
  }
  return h > 23 || min > 59 ? null : h * 60 + min;
}

function parseHours(open: string, close: string): Hours | "always" | null {
  if (/24\s*(hours?|hrs?|[x*\/]\s*7)|always/i.test(open)) return "always";
  const start = parseTime(open);
  const end = parseTime(close);
  return start === null || end === null ? null : { start, end };
}

export const parseShops = (rows: Rows): Shop[] =>
  table(rows, "Shops", "name").filter((r) => r.name).map((r) => ({
    name: r.name, hours: parseHours(r.opens ?? "", r.closes ?? ""),
    phone: r.phone ?? "", whatsapp: r.whatsapp ?? "", notes: r.notes ?? "",
  }));

export const parseContacts = (rows: Rows): Contact[] =>
  table(rows, "Contacts", "role").filter((r) => r.name || r.role).map((r) => ({
    group: r.group || "Other", name: r.name ?? "", role: r.role ?? "",
    phone: r.phone ?? "", whatsapp: r.whatsapp ?? "", pinned: /^y/i.test(r.pinned ?? ""),
  }));

export const parseRules = (rows: Rows): Rule[] =>
  table(rows, "Rules", "topic").filter((r) => r.topic).map((r) => ({
    topic: r.topic, text: r.rule ?? "", updated: r["last updated"] ?? "",
  }));

export function parseMealTimes(rows: Rows): MealTimes {
  const found: Partial<MealTimes> = {};
  for (const r of table(rows, "Meal times", "meal")) {
    const meal = mealOf(r.meal);
    const hours = parseHours(r.starts ?? "", r.ends ?? "");
    if (meal && hours && hours !== "always") found[meal] = hours;
  }
  for (const k of MEALS) if (!found[k]) throw new Error(`The Meal times tab needs a start and end time for ${k}`);
  return found as MealTimes;
}


export function parsePOCs(rows: Rows): HostelPOC[] {
  const headerIndex = rows.findIndex((r) => r.some((c) => c.trim().toLowerCase() === "name"));
  if (headerIndex < 0) throw new Error('The Hostel POCs sheet needs a "Name" column.');
  const heads = rows[headerIndex].map((h) => h.trim().toLowerCase().replace(/\s+/g, " "));
  const col = (...names: string[]) => heads.findIndex((h) => names.includes(h));
  const nameCol = col("name");
  const rollCol = col("roll no", "roll number", "rollno");
  const phoneCol = col("contact no", "contact number", "phone", "phone no", "mobile", "mobile no");
  const hostelCol = col("hostel", "hostel name");
  const responsibilityCol = col("responsibility", "role");
  return rows.slice(headerIndex + 1).filter((r) => (r[nameCol] ?? "").trim()).map((r) => ({
    name: (r[nameCol] ?? "").trim(),
    rollNo: rollCol >= 0 ? (r[rollCol] ?? "").trim() : "",
    contactNo: phoneCol >= 0 ? (r[phoneCol] ?? "").trim() : "",
    hostel: hostelCol >= 0 ? (r[hostelCol] ?? "").trim() : "",
    responsibility: responsibilityCol >= 0 ? (r[responsibilityCol] ?? "").trim() : "",
  }));
}

export function parseIssuesResolved(rows: Rows): number {
  const headerIndex = rows.findIndex((r) => r.some((c) => /^(resolved|count|issues resolved|status)$/i.test(c.trim())));
  if (headerIndex < 0) throw new Error('Issues sheet needs a "resolved", "count" or "status" column.');
  const heads = rows[headerIndex].map((c) => c.trim().toLowerCase());
  const statusCol = heads.findIndex((h) => h === "status");
  if (statusCol >= 0) return rows.slice(headerIndex + 1).filter((r) => /^(resolved|closed|done)$/i.test((r[statusCol] ?? "").trim())).length;
  const col = heads.findIndex((h) => ["resolved", "count", "issues resolved"].includes(h));
  for (let i = headerIndex + 1; i < rows.length; i++) {
    const raw = (rows[i][col] ?? "").replace(/,/g, "").trim();
    const n = Number(raw);
    if (raw && Number.isFinite(n)) return Math.max(0, Math.floor(n));
  }
  throw new Error("No resolved-issues count found in the Issues sheet.");
}


export function parseDoctors(rows: Rows): DoctorContact[] {
  return table(rows, "Doctor", "name").filter((r) => r.name).map((r) => ({
    name: r.name, designation: r.designation ?? "", phone: r.phone ?? "",
    day: r.day ?? "", time: r.time ?? "",
  }));
}

export function parseWevolve(rows: Rows): WevolveMember[] {
  return table(rows, "WEVolve", "name").filter((r) => r.name).map((r) => ({
    name: r.name, designation: r.designation ?? "", section: r.section ?? "",
    phone: r.phone ?? "", email: r.email ?? "",
  }));
}
