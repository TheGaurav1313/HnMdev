import { useEffect, useState } from "react";
import { SHEETS } from "./config";
import bundled from "./generated/content.json";
import { parseCSV, parseContacts, parseIssuesResolved, parseMealTimes, parseMenuPair, parseMenus, parsePOCs, parseRules, parseShops } from "./lib/parse";
import type { Content, Rows } from "./lib/types";

const STORE = "hnm-content-v2";
const BASE: Content = {
  ...(bundled as unknown as Content),
  pocs: [], issuesResolved: null,
};
function saved(): Partial<Content> {
  try { return JSON.parse(localStorage.getItem(STORE) ?? "{}"); } catch { return {}; }
}
async function rows(url: string): Promise<Rows> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Google Sheet: ${res.status}`);
  return parseCSV(await res.text());
}

/** Bundled content first, then the last good sheet copy, then live updates. */
export function useContent(): { content: Content; stale: boolean } {
  const [content, setContent] = useState<Content>(() => ({ ...BASE, ...saved() }));
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let last = 0;
    const refresh = async () => {
      if (document.hidden || Date.now() - last < 60_000) return;
      last = Date.now();
      const tasks: Promise<Partial<Content>>[] = [];
      if (SHEETS.previousMenu && SHEETS.nextMenu) tasks.push((async () => ({ menus: parseMenuPair(await rows(SHEETS.previousMenu), await rows(SHEETS.nextMenu)) }))());
      else if (SHEETS.previousMenu) tasks.push((async () => ({ menus: parseMenus(await rows(SHEETS.previousMenu)) }))());
      if (SHEETS.shops) tasks.push(rows(SHEETS.shops).then((r) => ({ shops: parseShops(r) })));
      if (SHEETS.contacts) tasks.push(rows(SHEETS.contacts).then((r) => ({ contacts: parseContacts(r) })));
      if (SHEETS.rules) tasks.push(rows(SHEETS.rules).then((r) => ({ rules: parseRules(r) })));
      if (SHEETS.mealTimes) tasks.push(rows(SHEETS.mealTimes).then((r) => ({ mealTimes: parseMealTimes(r) })));
      if (SHEETS.pocs) tasks.push(rows(SHEETS.pocs).then((r) => ({ pocs: parsePOCs(r) })));
      if (SHEETS.issues) tasks.push(rows(SHEETS.issues).then((r) => ({ issuesResolved: parseIssuesResolved(r) })));
      if (!tasks.length) return;
      const results = await Promise.allSettled(tasks);
      const fresh: Partial<Content> = {};
      for (const result of results) {
        if (result.status === "fulfilled") Object.assign(fresh, result.value);
        else console.warn("Keeping the last good copy.", result.reason);
      }
      setStale(results.some((r) => r.status === "rejected"));
      setContent((current) => {
        const updated = { ...current, ...fresh };
        try { localStorage.setItem(STORE, JSON.stringify(updated)); } catch { /* storage full or blocked */ }
        return updated;
      });
    };
    void refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, []);
  return { content, stale };
}
