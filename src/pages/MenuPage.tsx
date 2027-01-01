
import { useRef, useState } from "react";
import { useStoredFlag } from "../hooks";
import { campusClock, dayOf, formatDate, formatTime, mealStatus, menuFor, shiftDate } from "../lib/time";
import { MEALS, cap, type Content } from "../lib/types";
import { DishList, PageHead } from "../ui";

export function MenuPage({
  content,
  now,
  stale,
  loading,
  error,
  updatedAt,
  retry,
}: {
  content: Content;
  now: number;
  stale: boolean;
  loading: boolean;
  error: boolean;
  updatedAt: number | null;
  retry: () => void;
}) {
  const today = campusClock(now).date;
  const [picked, setPicked] = useState<string | null>(null);
  const [vegOnly, setVegOnly] = useStoredFlag("hnm-veg-only");
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const week = Array.from({ length: 7 }, (_, i) => shiftDate(today, i));
  const date = picked && week.includes(picked) ? picked : today;
  const menu = menuFor(content.menus, date);
  const day = menu?.days[dayOf(date)];
  const status = mealStatus(now, content.mealTimes, content.menus);

  return (
    <>
      <PageHead title="Mess menu" tone="amber">
        <label className="switch">
          <input
            type="checkbox"
            checked={vegOnly}
            onChange={(e) => setVegOnly(e.target.checked)}
          />
          <span />
          Veg only
        </label>
      </PageHead>

      <div className="page"
        onTouchStart={(e) => {
          if ((e.target as HTMLElement).closest(".days")) {
            touchStart.current = null;
            return;
          }
          const t = e.touches[0];
          touchStart.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStart.current) return;
          const dx = e.changedTouches[0].clientX - touchStart.current.x;
          const dy = e.changedTouches[0].clientY - touchStart.current.y;
          touchStart.current = null;
          if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            const index = week.indexOf(date);
            const next = Math.max(0, Math.min(week.length - 1, index + (dx < 0 ? 1 : -1)));
            if (next !== index) setPicked(week[next]);
          }
        }}>
        {loading && !content.menus.length ? (
          <div className="menu-state" role="status">
            <div className="menu-skeleton" />
            <div className="menu-skeleton short" />
            <p>Loading the latest mess menu…</p>
          </div>
        ) : error && !content.menus.length ? (
          <div className="menu-state" role="alert">
            <h2>Menu temporarily unavailable</h2>
            <p>
              We couldn't load the menu from Google Sheets. Please try again.
            </p>
            <button className="retry-button" onClick={retry}>
              Try again
            </button>
          </div>
        ) : (
          <>
            {stale && (
              <p className="notice">
                Couldn't get the latest update. Showing the last successfully
                loaded copy
                {updatedAt
                  ? ` from ${new Date(updatedAt).toLocaleString("en-IN")}`
                  : ""}
                .
              </p>
            )}

            <div className="days" role="group" aria-label="Choose a day">
              {week.map((d) => (
                <button
                  key={d}
                  aria-pressed={d === date}
                  onClick={() => setPicked(d)}
                >
                  <strong>
                    {d === today ? "Today" : cap(dayOf(d)).slice(0, 3)}
                  </strong>
                  <span>
                    {formatDate(d, { day: "numeric", month: "short" })}
                  </span>
                </button>
              ))}
            </div>

            {day ? (
              <div className="meals">
                {MEALS.map((m) => {
                  const live =
                    status.live && status.meal === m && date === today;
                  const t = content.mealTimes[m];

                  return (
                    <section
                      key={m}
                      className={live ? `meal sky-${m} live` : `meal sky-${m}`}
                    >
                      <header>
                        <h2>{cap(m)}</h2>
                        <p>
                          {formatTime(t.start)} to {formatTime(t.end)}
                          {live && <b>Serving now</b>}
                        </p>
                      </header>

                      <DishList dishes={day[m]} vegOnly={vegOnly} />

                      {menu!.always[m].length > 0 && (
                        <p className="always">
                          Always there: {menu!.always[m].join(", ")}
                        </p>
                      )}
                    </section>
                  );
                })}
              </div>
            ) : (
              <div className="empty">
                <h2>No menu for {formatDate(date)} yet</h2>
                <p>It'll show here once the committee adds it.</p>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
