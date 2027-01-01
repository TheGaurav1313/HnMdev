/** Reads content/hnm-content.xlsx and writes the copy that ships inside the app. */
import { mkdirSync, writeFileSync } from "node:fs";
import { readSheet } from "read-excel-file/node";
import { menuWarnings, parseContacts, parseMealTimes, parseMenuPair, parseRules, parseShops } from "../src/lib/parse.ts";
import type { Content, Rows } from "../src/lib/types.ts";

const FILE = "content/hnm-content.xlsx";
const MENU_FILE = "content/menu-transition-example.xlsx";
// Excel may store times and dates as real dates rather than text.
const text = (c: unknown): string => {
  if (c === null || c === undefined) return "";
  if (!(c instanceof Date)) return String(c);
  return c.getUTCFullYear() < 1905
    ? c.toISOString().slice(11, 16)
    : c.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};
const tab = async (name: string): Promise<Rows> =>
  (await readSheet(FILE, name)).map((r) => r.map(text));
const menuTab = async (name: string): Promise<Rows> =>
  (await readSheet(MENU_FILE, name)).map((r) => r.map(text));

const content: Content = {
  menus: parseMenuPair(await menuTab("December 2026 Menu"), await menuTab("January 2027 Menu")),
  shops: parseShops(await tab("Shops")),
  contacts: parseContacts(await tab("Contacts")),
  rules: parseRules(await tab("Rules")),
  mealTimes: parseMealTimes(await tab("Meal times")),
  pocs: [],
  issuesResolved: null,
  doctors: [],
  wevolve: [],
};
mkdirSync("src/generated", { recursive: true });
writeFileSync("src/generated/content.json", JSON.stringify(content, null, 1));
for (const m of content.menus) console.log(`Menu: ${m.title} (${m.from} to ${m.to})`);
for (const w of menuWarnings(content.menus)) console.warn("Check: " + w);
