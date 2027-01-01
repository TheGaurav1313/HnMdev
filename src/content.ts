import { useCallback, useEffect, useRef, useState } from "react";
import { SHEETS } from "./config";
import { parseCSV, parseContacts, parseIssuesResolved, parseMealTimes, parseMenuPair, parseMenus, parsePOCs, parseRules, parseShops, parseDoctors, parseWevolve } from "./lib/parse";
import type { Content, Rows } from "./lib/types";

// Versioned separately so a previously stored bundled/historical menu is never
// mistaken for a successfully fetched live Google Sheets copy.
// Bump the cache key so clients discard previously cached incorrect/midnight meal timings.
const STORE = "hnm-content-v4-live";
const DEFAULT_MEAL_TIMES: Content["mealTimes"] = {
  breakfast: { start: 8 * 60, end: 10 * 60 + 30 },
  lunch: { start: 13 * 60, end: 14 * 60 + 30 },
  snacks: { start: 17 * 60, end: 18 * 60 },
  dinner: { start: 20 * 60, end: 21 * 60 + 30 },
};
const EMPTY: Content = {
  menus: [], shops: [], contacts: [], rules: [], pocs: [], issuesResolved: null, doctors: [], wevolve: [],
  mealTimes: DEFAULT_MEAL_TIMES,
};
function validMealTimes(value: unknown): value is Content["mealTimes"] {
  if (!value || typeof value !== "object") return false;
  return (["breakfast", "lunch", "snacks", "dinner"] as const).every((meal) => {
    const hours = (value as Content["mealTimes"])[meal];
    return !!hours && Number.isFinite(hours.start) && Number.isFinite(hours.end) && hours.start >= 0 && hours.start < 1440 && hours.end > hours.start && hours.end <= 2880;
  });
}
interface SavedContent { content: Partial<Content>; updatedAt: number | null }
function saved(): SavedContent | null {
  try {
    const value = JSON.parse(localStorage.getItem(STORE) ?? "null") as SavedContent | null;
    return value && value.content && (value.updatedAt === null || typeof value.updatedAt === "number") ? value : null;
  } catch { return null; }
}
async function rows(url: string): Promise<Rows> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`Google Sheet: ${res.status}`);
  return parseCSV(await res.text());
}

export interface ContentState {
  content: Content;
  loading: boolean;
  stale: boolean;
  error: boolean;
  updatedAt: number | null;
  retry: () => void;
}

/** Live Google Sheets are the source of truth; only previously fetched live data is cached. */
export function useContent(): ContentState {
  const [initial] = useState(() => saved());
  const [content, setContent] = useState<Content>(() => ({ ...EMPTY, ...(initial?.content ?? {}), mealTimes: validMealTimes(initial?.content.mealTimes) ? initial.content.mealTimes : DEFAULT_MEAL_TIMES }));
  const [loading, setLoading] = useState(true);
  const [stale, setStale] = useState(() => Boolean(initial?.content.menus?.length));
  const [error, setError] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<number | null>(initial?.updatedAt ?? null);
  const [attempt, setAttempt] = useState(0);
  const contentRef = useRef(content);
  const updatedAtRef = useRef(updatedAt);

  const retry = useCallback(() => { setError(false); setLoading(true); setAttempt((n) => n + 1); }, []);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      const tasks: Promise<Partial<Content>>[] = [];
      if (SHEETS.previousMenu && SHEETS.nextMenu) {
        tasks.push((async () => ({ menus: parseMenuPair(await rows(SHEETS.previousMenu), await rows(SHEETS.nextMenu)) }))());
      } else if (SHEETS.previousMenu) {
        tasks.push(rows(SHEETS.previousMenu).then((r) => ({ menus: parseMenus(r) })));
      }
      if (SHEETS.shops) tasks.push(rows(SHEETS.shops).then((r) => ({ shops: parseShops(r) })));
      if (SHEETS.contacts) tasks.push(rows(SHEETS.contacts).then((r) => ({ contacts: parseContacts(r) })));
      if (SHEETS.rules) tasks.push(rows(SHEETS.rules).then((r) => ({ rules: parseRules(r) })));
      if (SHEETS.mealTimes) tasks.push(rows(SHEETS.mealTimes).then((r) => ({ mealTimes: parseMealTimes(r) })));
      if (SHEETS.pocs) tasks.push(rows(SHEETS.pocs).then((r) => ({ pocs: parsePOCs(r) })));
      if (SHEETS.issues) tasks.push(rows(SHEETS.issues).then((r) => ({ issuesResolved: parseIssuesResolved(r) })));
      if (SHEETS.doctors) tasks.push(rows(SHEETS.doctors).then((r) => ({ doctors: parseDoctors(r) })));
      if (SHEETS.wevolve) tasks.push(rows(SHEETS.wevolve).then((r) => ({ wevolve: parseWevolve(r) })));

      if (!tasks.length) {
        if (active) { setLoading(false); setError(true); }
        return;
      }
      const results = await Promise.allSettled(tasks);
      if (!active) return;
      const fresh: Partial<Content> = {};
      for (const result of results) {
        if (result.status === "fulfilled") Object.assign(fresh, result.value);
        else console.warn("Google Sheets update failed; retaining the last successful live copy.", result.reason);
      }
      const menuFailed = results[0]?.status === "rejected";
      const hasLiveMenu = Array.isArray(fresh.menus) ? fresh.menus.length > 0 : contentRef.current.menus.length > 0;
      const timestamp = fresh.menus ? Date.now() : updatedAtRef.current;
      setContent((current) => {
        const updated = { ...current, ...fresh, mealTimes: validMealTimes(fresh.mealTimes) ? fresh.mealTimes : current.mealTimes };
        contentRef.current = updated;
        if (Object.keys(fresh).length && timestamp !== null) {
          try { localStorage.setItem(STORE, JSON.stringify({ content: updated, updatedAt: timestamp })); } catch { /* storage unavailable */ }
        }
        return updated;
      });
      if (fresh.menus) { updatedAtRef.current = timestamp; setUpdatedAt(timestamp); }
      setStale(menuFailed && hasLiveMenu);
      setError(menuFailed && !hasLiveMenu);
      setLoading(false);
    };
    void refresh();
    const onVisible = () => { if (!document.hidden) void refresh(); };
    window.addEventListener("online", refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.removeEventListener("online", refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // `attempt` intentionally triggers an explicit retry; initial content is read once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return { content, loading, stale, error, updatedAt, retry };
}
