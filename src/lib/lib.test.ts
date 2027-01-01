import { describe, expect, it } from "vitest";
import * as P from "./parse";
import { campusClock, isOpen, mealStatus, menuFor, telLink } from "./time";
import content from "../generated/content.json";
import type { Content } from "./types";

const { menus, mealTimes, shops } = content as unknown as Content;
const at = (s: string) => Date.parse(s + "+05:30");
const mini = (title: string, dish: string) => [[title, ""], ["Day", "Lunch"], ["Monday", dish]];

describe("menu workbook transition", () => {
  it("reads every meal of the week", () => {
    expect(menus).toHaveLength(2);
    expect(menus[0]).toMatchObject({ from: "2026-12-01", to: "2027-01-03" });
    expect(menus[1]).toMatchObject({ from: "2027-01-04", to: "2027-01-31" });
    expect(P.menuWarnings(menus)).toEqual([]);
    expect(menus[0].days.sunday!.lunch.map((d) => d.name)).toEqual(["Veg Kohlapuri", "Plain Rice", "Dal Fry", "Roti", "Fruits", "Masala Chaach"]);
    expect(menus[0].always.breakfast).toEqual(["Cornflakes", "Bread/Toast", "Butter/Jam", "Milk", "Tea", "Coffee"]);
    expect(menus[0].always.lunch).toEqual([]);
  });
  it("marks exactly the non-veg dishes", () => {
    const nv = Object.values(menus[0].days).flatMap((d) => Object.values(d!).flat()).filter((d) => !d.veg).map((d) => d.name);
    expect(nv).toContain("Chilli Chicken");
    expect(nv).toContain("Chicken Biryani");
    expect(nv).toContain("Butter Chicken/Mutton Roganjosh");
  });
});

describe("dishes", () => {
  it.each([["Paneer Bhurji", true], ["Veg Biryani", true], ["Eggless Cake", true], ["Chicken / Paneer Roll", false], ["Veg Biryani / Chicken Biryani", false], ["Egg Bhurji / Paneer Bhurji", false], ["Soya Keema", true], ["Bhurjee (V)", true], ["Special Curry (NV)", false]])("%s", (n, veg) => {
    expect(P.parseDish(n)!.veg).toBe(veg);
  });
  it("removes the mark from the name", () => expect(P.parseDish("Special Curry (NV)")!.name).toBe("Special Curry"));
});

describe("menu dates", () => {
  it.each([
    ["Mess Menu for February 2028", "2028-02-01", "2028-02-29"],
    ["Mess Menu for 1-15 January 2027", "2027-01-01", "2027-01-15"],
    ["Mess Menu 16th to 31st Jan 2027", "2027-01-16", "2027-01-31"],
    ["Mess Menu for 25 Dec to 5 Jan 2027", "2026-12-25", "2027-01-05"],
    ["Mess Menu for January 1–15, 2027", "2027-01-01", "2027-01-15"],
  ])("%s", (t, from, to) => expect(P.parseMenuDates(t)).toEqual({ from, to }));
  it.each(["Mess Menu", "Mess Menu for 1-31 February 2027", "Mess Menu for 15-1 January 2027"])("rejects %s", (t) =>
    expect(() => P.parseMenuDates(t)).toThrow());
});

describe("layouts", () => {
  it("reads two menus in one tab and switches on the start date", () => {
    const two = P.parseMenus([...mini("Mess Menu for December 2026", "Rajma"), ["", ""], ...mini("Mess Menu for 1-15 January 2027", "Kadhi")]);
    expect(menuFor(two, "2026-12-31")!.days.monday!.lunch[0].name).toBe("Rajma");
    expect(menuFor(two, "2027-01-01")!.days.monday!.lunch[0].name).toBe("Kadhi");
    expect(menuFor(two, "2027-01-16")).toBeNull();
  });
  it("uses the implementation date in the next sheet, including ambiguous numeric dates", () => {
    const previous = [["", "Mess Menu for December 2026"], ["", "Day", "Lunch"], ["", "Monday", "Rajma"]];
    const next = [[""], ["", "Mess Menu for January 2027", "", "", "", "", "", "Date of implementation", "1/4/2027"], ["", "Day", "Lunch"], ["", "Monday", "Kadhi"]];
    expect(P.parseMenuPair(previous, next).map((m) => [m.from, m.to])).toEqual([["2026-12-01", "2027-01-03"], ["2027-01-04", "2027-01-31"]]);
  });
  it("reads one row per dish and quoted CSV cells", () => {
    const rows = P.parseCSV('Mess Menu for December 2026,\r\nDay,Lunch\r\nMonday,"Rajma\nRoti"\r\n,Lassi\r\n');
    expect(P.parseMenus(rows)[0].days.monday!.lunch.map((d) => d.name)).toEqual(["Rajma", "Roti", "Lassi"]);
  });
  it("refuses a sheet with no title", () => expect(() => P.parseMenus(mini("x", "Rajma"))).toThrow(/title/));
});

describe("clock", () => {
  it("uses India time", () => expect(campusClock(Date.parse("2026-12-29T20:00:00Z"))).toMatchObject({ date: "2026-12-30", day: "wednesday", minutes: 90 }));
  it("changes over exactly when a meal ends", () => {
    expect(mealStatus(at("2026-12-28T14:29:59"), mealTimes, menus)).toMatchObject({ live: true, meal: "lunch", secondsLeft: 1 });
    expect(mealStatus(at("2026-12-28T14:30:00"), mealTimes, menus)).toMatchObject({ live: false, meal: "snacks", secondsLeft: 9000 });
  });
  it("rolls over to tomorrow's breakfast", () => {
    const s = mealStatus(at("2026-12-28T22:00:00"), mealTimes, menus);
    expect(s).toMatchObject({ meal: "breakfast", tomorrow: true, date: "2026-12-29", secondsLeft: 36000 });
    expect(s.dishes[0].name).toBe("Uttapam");
  });
  it("has no dishes once the menu has run out", () => expect(mealStatus(at("2026-12-31T22:00:00"), mealTimes, menus)).toMatchObject({ menu: null, dishes: [] }));
});

describe("shops", () => {
  const open = (h: number) => shops.filter((s) => s.hours && isOpen(s.hours, h * 60)).map((s) => s.name);
  it("handles closing after midnight", () => {
    expect(open(3.5)).toEqual(["Nescafe", "Sharma ji", "Jha ji"]);
    expect(open(4)).toEqual(["Sharma ji"]);
    expect(open(12)).toEqual(["Nescafe", "Sharma ji", "Mom's Cube"]);
    expect(open(23)).toHaveLength(4);
  });
});

it("builds dialable links", () => {
  expect(telLink("98765 43210")).toBe("tel:+919876543210");
  expect(telLink("+91 98765-43210")).toBe("tel:+919876543210");
  expect(telLink("112")).toBe("tel:112");
});

describe("hostel POC directory", () => {
  it("reads the new contact and hostel columns and keeps leadership roles identifiable", () => {
    const pocs = P.parsePOCs([
      ["Name", "Roll No", "Contact No", "Hostel", "Responsibility"],
      ["Nishit Singh", "25PGBN012", "6386226498", "", "Secretary"],
      ["Animesh Gupta", "26PGBN014", "8222900727", "", "Joint Secretary"],
      ["Manan Sethi", "26PGHR096", "8448532666", "CM South", "Water"],
    ]);
    expect(pocs[0]).toMatchObject({ name: "Nishit Singh", rollNo: "25PGBN012", contactNo: "6386226498", hostel: "", responsibility: "Secretary" });
    expect(pocs[1].responsibility).toBe("Joint Secretary");
    expect(pocs[2]).toMatchObject({ hostel: "CM South", responsibility: "Water" });
  });
});
