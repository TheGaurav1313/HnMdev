import { useState, type ReactNode } from "react";
import { Campus } from "../Campus";
import { Install } from "../Install";
import { campusClock, dayOf, formatDate, formatDuration, formatTime, mealStatus } from "../lib/time";
import { MEALS, cap, type Content, type MealKey } from "../lib/types";
import { DishList, Icon } from "../ui";
import { ShopRows } from "./Lists";

export type Go = (to: string) => void;
export const Link = ({ to, go, className, children, current }: { to: string; go: Go; className?: string; children: ReactNode; current?: boolean }) => (
  <a href={to} className={className} aria-current={current ? "page" : undefined}
    onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(to); }}>{children}</a>
);

export function Home({ content, now, go, loading, error, retry }: { content: Content; now: number; go: Go; loading: boolean; error: boolean; retry: () => void }) {
  const s = mealStatus(now, content.mealTimes, content.menus);
  const [picked, setPicked] = useState<MealKey | null>(null);
  const meal = picked ?? s.meal;
  const t = content.mealTimes[meal];
  const day = s.menu?.days[dayOf(s.date)];
  const done = !s.tomorrow && campusClock(now).minutes >= t.end;
  const when = meal === s.meal
    ? `${s.live ? "Serving now · ends" : "Starts in"} ${formatDuration(s.secondsLeft)}`
    : done ? "Finished for today" : s.tomorrow ? "Tomorrow" : "Later today";

  return (
    <>
      <section className={`home-hero sky-${meal}`}>
        <div className="home-hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> MDI GURGAON · HOSTEL & MESS</div>
          <p className="hero-kicker">Campus life, sorted.</p>
          <h1>Your everyday<br /><em>essentials.</em></h1>
          <p className="hero-sub">Good food, useful numbers and everything hostel-life needs. All in one place.</p>
          <div className="hero-meta"><span className="hero-date">{formatDate(campusClock(now).date, { weekday: "long", day: "numeric", month: "long" })}</span><span className="hero-divider" /> <span>One campus. One page.</span></div>
        </div>
        <div className="hero-visual"><Campus meal={meal} /><div className="hero-stamp"><span>HnM</span><small>THE CAMPUS<br />COMPANION</small></div></div>
      </section>

      <section className="home-nextmeal">
        <div className="section-overline">ON THE MENU</div>
        <div className="home-meal-grid">
          <div className="meal-intro">
            <div className="meal-intro-top"><span className="live-label"><i /> {s.live ? "CURRENTLY SERVING" : "COMING UP NEXT"}</span><span className="meal-time">{formatTime(t.start)} – {formatTime(t.end)}</span></div>
            <h2>{cap(meal)}<span>.</span></h2>
            <p className="meal-countdown">{when}</p>
            <div className="meal-tabs" role="group" aria-label="Choose a meal">
              {MEALS.map((m) => <button key={m} aria-pressed={m === meal} onClick={() => setPicked(m)}>{cap(m)}</button>)}
            </div>
          </div>
          <div className="meal-dishes-panel">
            <div className="dish-panel-heading"><span>{s.tomorrow ? "TOMORROW'S MENU" : "TODAY'S MENU"}</span><span>{formatDate(s.date, { day: "numeric", month: "short" })}</span></div>
            {day ? <DishList dishes={day[meal]} /> : loading ? <p className="big-note">Loading the latest menu…</p> : error ? <div className="home-menu-error"><p className="big-note">Menu temporarily unavailable.</p><button className="retry-button" onClick={retry}>Try again</button></div> : <p className="big-note">Menu for {formatDate(s.date)} hasn't been added yet.</p>}
            {day && s.menu!.always[meal].length > 0 && <p className="always">Always available · {s.menu!.always[meal].join(" · ")}</p>}
            <Link to="/menu" go={go} className="text-link">Explore the full menu <Icon name="arrow" /></Link>
            <a className="room-order-button" href={`https://mail.google.com/mail/?view=cm&fs=1&to=hnm%40mdi.ac.in&su=${encodeURIComponent("Request to take mess food to room")}&body=${encodeURIComponent("Hello HnM Team,\n\nI would like to request permission to take my mess food to my room.\n\nReason: [Please enter your reason]\nRoll Number: [Enter your roll number]\nRoom Number: [Enter your room number]\n\nThank you.")}`} target="_blank" rel="noopener noreferrer">Take mess food to room <Icon name="arrow" /></a>
          </div>
        </div>
      </section>

      <section className="quick-section">
        <div className="section-overline">THE CAMPUS DIRECTORY</div>
        <div className="quick-grid">
          <Link to="/order" go={go} className="quick-card quick-order"><span className="quick-index">01 / FOOD</span><span className="quick-icon"><Icon name="order" /></span><h2>Order<br />on call</h2><p>Mom's Cube, Sharma Ji, Nescafe & more.</p><span className="quick-arrow"><Icon name="arrow" /></span></Link>
          <Link to="/contacts" go={go} className="quick-card quick-contacts"><span className="quick-index">02 / PEOPLE</span><span className="quick-icon"><Icon name="phone" /></span><h2>Important<br />contacts</h2><p>Numbers you need, right when you need them.</p><span className="quick-arrow"><Icon name="arrow" /></span></Link>
          <Link to="/rules" go={go} className="quick-card quick-rules"><span className="quick-index">03 / KNOW-HOW</span><span className="quick-icon"><Icon name="rules" /></span><h2>Hostel<br />rules</h2><p>Know the guidelines. Avoid the guesswork.</p><span className="quick-arrow"><Icon name="arrow" /></span></Link>
          <Link to="/pocs" go={go} className="quick-card quick-pocs"><span className="quick-index">04 / SUPPORT</span><span className="quick-icon"><Icon name="people" /></span><h2>Hostel<br />POCs</h2><p>Find your point of contact by name or section.</p><span className="quick-arrow"><Icon name="arrow" /></span></Link>
          <Link to="/doctor" go={go} className="quick-card quick-doctor"><span className="quick-index">05 / HEALTH</span><span className="quick-icon"><Icon name="doctor" /></span><h2>Doctor &<br />emergency</h2><p>Doctor, nurse and ambulance contact details.</p><span className="quick-arrow"><Icon name="arrow" /></span></Link>
          <Link to="/wevolve" go={go} className="quick-card quick-wevolve"><span className="quick-index">06 / WELLBEING</span><span className="quick-icon"><Icon name="wevolve" /></span><h2>WEvolve</h2><p>Reach the MDI counselling cell and its members.</p><span className="quick-arrow"><Icon name="arrow" /></span></Link>
        </div>
      </section>

      <section className="home-community">
        <div className="community-copy"><div className="section-overline">YOUR VOICE MATTERS</div><h2>Better mess,<br /><em>better every day.</em></h2><p>Help the committee understand what is working, what could be better and what you'd like to see on the menu.</p></div>
        <div className="community-actions">
          <Link to="/suggestions" go={go} className="community-link"><span><small>HAVE A DISH IN MIND?</small><strong>Suggest next month's menu</strong></span><Icon name="arrow" /></Link>
          <Link to="/feedback" go={go} className="community-link"><span><small>HOW WAS TODAY'S FOOD?</small><strong>Give daily mess feedback</strong></span><Icon name="arrow" /></Link>
          <div className="digicampus-download"><small>NEED THE CAMPUS APP?</small><strong>Download Digiicampus</strong><div><a href="https://play.google.com/store/apps/details?id=com.butterflyinnovations.collpoll" target="_blank" rel="noopener noreferrer">Google Play</a><a href="https://apps.apple.com/in/app/digiicampus/id1116964682" target="_blank" rel="noopener noreferrer">App Store</a></div></div>
        </div>
      </section>

      <section className="impact-strip"><div><span className="section-overline">YOU SPOKE. WE'RE WORKING.</span><p>{content.issuesResolved === null ? "Issue tracker will be connected here" : "Issues resolved by the HnM team"}</p></div><strong className="impact-number">{content.issuesResolved === null ? "—" : content.issuesResolved.toLocaleString("en-IN")}<sup>{content.issuesResolved === null ? "" : "+"}</sup></strong><span className="impact-caption">AND COUNTING</span></section>
      <section className="home-order-preview band red"><h2><Link to="/order" go={go}>Order on call <Icon name="arrow" /></Link></h2><ShopRows content={content} now={now} /></section>
      <section className="mess-timings"><div className="section-overline">MESS TIMINGS</div><div className="mess-timing-grid">{MEALS.map((m) => <div key={m}><span>{cap(m)}</span><strong>{formatTime(content.mealTimes[m].start)} – {formatTime(content.mealTimes[m].end)}</strong></div>)}</div></section>
      <Install />
      <footer><div className="footer-credit"><span className="footer-credit-label">Developed by</span><div><a href="https://www.linkedin.com/in/chakrabortygaurav13/" target="_blank" rel="noopener noreferrer">Gaurav Chakraborty</a><span> & </span><a href="https://www.linkedin.com/in/shvmsachdeva/" target="_blank" rel="noopener noreferrer">Shivam Sachdeva</a></div></div><div className="footer-org">HOSTEL & MESS COMMITTEE · MDI GURGAON</div></footer>
    </>
  );
}
