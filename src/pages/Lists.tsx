import { useState } from "react";
import { campusClock, formatDuration, formatTime, isOpen, telLink } from "../lib/time";
import type { Content, Shop } from "../lib/types";
import { PageHead, PhoneActions } from "../ui";

function shopStatus(shop: Shop, minutes: number): { open: boolean; text: string } {
  if (!shop.hours) return { open: false, text: "Hours to be added" };
  if (shop.hours === "always") return { open: true, text: "Open 24 hours, every day" };
  const open = isOpen(shop.hours, minutes);
  const target = open ? shop.hours.end : shop.hours.start;
  const left = (target - minutes + 1440) % 1440 || 1440;
  const soon = left <= 60 ? ` (in ${formatDuration(left * 60)})` : "";
  return { open, text: `${open ? "Closes" : "Opens"} at ${formatTime(target)}${soon}` };
}

export function ShopRows({ content, now }: { content: Content; now: number }) {
  const minutes = campusClock(now).minutes;
  const shops = content.shops.map((shop) => ({ shop, ...shopStatus(shop, minutes) })).sort((a, b) => Number(b.open) - Number(a.open));
  return (
    <ul className="shops">
      {shops.map(({ shop, open, text }) => (
        <li key={shop.name} className={open ? "" : "closed"}>
          <div className="row"><h3>{shop.name}</h3>{shop.hours && <span className={open ? "tag open" : "tag"}>{open ? "Open" : "Closed"}</span>}</div>
          <p>{text}</p>
          {shop.notes && <p>{shop.notes}</p>}
          <PhoneActions name={shop.name} phone={shop.phone} whatsapp={shop.whatsapp} />
        </li>
      ))}
    </ul>
  );
}

export const OrderPage = ({ content, now }: { content: Content; now: number }) => (
  <>
    <PageHead title="Order on call" tone="red"><p>Call the shop and place your order.</p></PageHead>
    <div className="page"><ShopRows content={content} now={now} /></div>
  </>
);

export function ContactsPage({ content }: { content: Content }) {
  const list = [...content.contacts].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const groups = [...new Set(list.map((c) => c.group))];
  return (
    <>
      <PageHead title="Important contacts" tone="green" />
      <div className="page">
      {list.every((c) => !c.phone && !c.whatsapp) && <p className="notice">The committee is still adding these numbers.</p>}
      <div className="groups">
        {groups.map((g) => (
          <section key={g} className="group">
            <h2>{g}</h2>
            <ul className="people">
              {list.filter((c) => c.group === g).map((c, i) => (
                <li key={i}>
                  <div><strong>{c.name || c.role}</strong>{c.name && c.role && <span>{c.role}</span>}</div>
                  <PhoneActions name={c.name || c.role} phone={c.phone} whatsapp={c.whatsapp} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      </div>
    </>
  );
}

export function RulesPage({ content }: { content: Content }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const written = content.rules.some((r) => r.text);
  const rules = content.rules.filter((r) => !q || `${r.topic} ${r.text}`.toLowerCase().includes(q));
  const topics = [...new Set(rules.map((r) => r.topic))];
  return (
    <>
      <PageHead title="Hostel rules" tone="blue" />
      <div className="page">
      {written
        ? <input className="search" type="search" placeholder="Search the rules" aria-label="Search the rules" value={query} onChange={(e) => setQuery(e.target.value)} />
        : <p className="notice">The committee is still adding the rules. These are the topics planned.</p>}
      {topics.length === 0 && <p className="notice">No rules match "{query}".</p>}
      <div className="groups">
        {topics.map((t) => {
          const items = rules.filter((r) => r.topic === t);
          const updated = items.filter((r) => r.updated).at(-1)?.updated;
          return (
            <section key={t} className="group">
              <h2>{t}</h2>
              {items.some((r) => r.text) ? <ul className="rules">{items.filter((r) => r.text).map((r, i) => <li key={i}>{r.text}</li>)}</ul> : <p className="pending">To be added</p>}
              {updated && <p className="quiet">Updated {updated}</p>}
            </section>
          );
        })}
      </div>
      </div>
    </>
  );
}


export function DoctorPage({ content }: { content: Content }) {
  const groups = ["Doctor", "Nurse", "Ambulance"];
  return (
    <>
      <PageHead title="Doctor & emergency" tone="green"><p>Medical assistance and emergency contacts on campus.</p></PageHead>
      <div className="page">
        {content.doctors.length === 0 && <p className="notice">Contact details are temporarily unavailable. Please try again later.</p>}
        {groups.map((group) => {
          const people = content.doctors.filter((person) => person.designation.toLowerCase() === group.toLowerCase());
          if (!people.length) return null;
          return <section className="poc-section" key={group}><div className="poc-section-title"><h2>{group === "Ambulance" ? "Emergency" : group}</h2><span>{people.length} contact{people.length === 1 ? "" : "s"}</span></div>
            <div className="poc-grid">{people.map((person) => <article className="poc-card" key={`${person.name}-${person.phone}`}>
              <span className="poc-monogram">{person.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
              <div className="poc-card-details"><h3>{person.name}</h3><p>{person.designation}</p>
                {person.day && <p className="doctor-hours">{person.day}</p>}{person.time && <p className="doctor-hours">{person.time}</p>}
                {person.phone && <a className="poc-phone" href={telLink(person.phone)}>Call {person.phone}</a>}
              </div></article>)}</div></section>;
        })}
        {content.doctors.length > 0 && !content.doctors.some((p) => groups.some((g) => p.designation.toLowerCase() === g.toLowerCase())) && <div className="poc-grid">{content.doctors.map((p) => <article className="poc-card" key={p.name}><div className="poc-card-details"><h3>{p.name}</h3><p>{p.designation}</p>{p.day && <p>{p.day}</p>}{p.time && <p>{p.time}</p>}{p.phone && <a className="poc-phone" href={telLink(p.phone)}>Call {p.phone}</a>}</div></article>)}</div>}
      </div>
    </>
  );
}

export function WevolvePage({ content }: { content: Content }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const people = content.wevolve.filter((p) => `${p.name} ${p.designation} ${p.section}`.toLowerCase().includes(q));
  const sections = [...new Set(people.map((p) => p.section).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const card = (p: Content["wevolve"][number]) => <article className="poc-card" key={`${p.name}-${p.section}`}>
    <span className="poc-monogram wevolve-monogram">{p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
    <div className="poc-card-details"><h3>{p.name}</h3>{p.designation && <p>{p.designation}</p>}{p.section && <span className="poc-responsibility">{p.section}</span>}
      {p.phone && <a className="poc-phone" href={telLink(p.phone)}>Call {p.phone}</a>}
      {p.email && <a className="poc-phone" href={`mailto:${p.email}`}>{p.email}</a>}
    </div></article>;
  return <><PageHead title="WEvolve" tone="green"><p>MDI Gurgaon’s counselling cell.</p></PageHead><div className="page">
    <div className="wevolve-intro"><img src="/wevolve-logo.png" alt="WEvolve counselling cell logo" /><p>A space to reach out, find support and grow together.</p></div>
    <input className="search" type="search" placeholder="Search name, designation or section" aria-label="Search WEVolve members" value={query} onChange={(e) => setQuery(e.target.value)} />
    {sections.map((section) => { const members = people.filter((p) => p.section === section); return <section className="poc-section" key={section}><div className="poc-section-title"><h2>{section}</h2><span>{members.length} member{members.length === 1 ? "" : "s"}</span></div><div className="poc-grid">{members.map(card)}</div></section>; })}
    {people.some((p) => !p.section) && <section className="poc-section"><div className="poc-section-title"><h2>Other members</h2></div><div className="poc-grid">{people.filter((p) => !p.section).map(card)}</div></section>}
    {!people.length && <div className="embed-placeholder"><h2>{content.wevolve.length ? "No matching members" : "WEvolve directory coming soon"}</h2><p>{content.wevolve.length ? "Try another name or section." : "The counselling cell team list will appear here."}</p></div>}
  </div></>;
}
