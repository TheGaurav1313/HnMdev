import type { ReactNode } from "react";
import { phoneDigits, telLink } from "./lib/time";
import type { Dish } from "./lib/types";

const PATHS = {
  home: "M4 11.5 12 4l8 7.5M6.5 10v9.5h11V10",
  menu: "M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21v-8M17 13c-2 0-2.5-2-2.5-4.500S16 3 17 3z",
  order: "M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2",
  phone: "M6 3.500h3l1.500 4.500-2 1.500a11 11 0 0 0 5 5l1.500-2 4.500 1.500v3a2 2 0 0 1-2.200 2A16 16 0 0 1 4 5.700a2 2 0 0 1 2-2.200z",
  rules: "M6 3.500h12v17H6zM9 8h6M9 12h6M9 16h3.500",
  arrow: "M5 12h14M13 6l6 6-6 6",
  people: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M20 8v6M23 11h-6",
  suggestion: "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
  feedback: "M4 4h16v13H8l-4 3zM8 9h8M8 13h5",
  doctor: "M12 3v18M3 12h18M7 7h.01M17 17h.01",
  wevolve: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v10M7 12h10",
};
export type IconName = keyof typeof PATHS;
export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
);

export const DishList = ({ dishes, vegOnly }: { dishes: Dish[]; vegOnly?: boolean }) => {
  const shown = vegOnly ? dishes.filter((d) => d.veg) : dishes;
  if (!shown.length) return <p className="quiet">{dishes.length ? "No veg dishes listed." : "Nothing listed for this meal."}</p>;
  return (
    <ul className="dishes">
      {shown.map((d, i) => (
        <li key={i}><span className={d.veg ? "mark veg" : "mark nonveg"} role="img" aria-label={d.veg ? "Veg" : "Non-veg"} />{d.name}</li>
      ))}
    </ul>
  );
};

export const PhoneActions = ({ name, phone, whatsapp }: { name: string; phone: string; whatsapp: string }) => {
  if (!phone && !whatsapp) return <p className="pending">Number to be added</p>;
  return (
    <div className="actions">
      {phone && <a className="btn" href={telLink(phone)} aria-label={`Call ${name}`}><Icon name="phone" />{phone}</a>}
      {whatsapp && <a className="btn ghost" href={`https://wa.me/${phoneDigits(whatsapp)}`} target="_blank" rel="noopener" aria-label={`WhatsApp ${name}`}>WhatsApp</a>}
    </div>
  );
};

export const PageHead = ({ title, tone, children }: { title: string; tone: string; children?: ReactNode }) => (
  <header className={`page-head ${tone}`}><h1>{title}</h1>{children}</header>
);
