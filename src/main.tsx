import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "./style.css";
import { useContent } from "./content";
import { useNow, usePath } from "./hooks";
import { Home, Link } from "./pages/Home";
import { ContactsPage, OrderPage, RulesPage, DoctorPage, WevolvePage } from "./pages/Lists";
import { MenuPage } from "./pages/MenuPage";
import { FeedbackPage, POCsPage, SuggestionsPage } from "./pages/Community";
import { Icon, type IconName } from "./ui";

const NAV: [string, string, IconName][] = [
  ["/", "Home", "home"], ["/menu", "Menu", "menu"], ["/order", "Order", "order"], ["/contacts", "Contacts", "phone"], ["/rules", "Rules", "rules"], ["/pocs", "POCs", "people"],
];
const ROUTES = new Set([...NAV.map(([p]) => p), "/doctor", "/wevolve", "/suggestions", "/feedback"]);
const LABELS: Record<string, string> = { "/suggestions": "Menu suggestions", "/feedback": "Daily mess feedback" };

function App() {
  const { content, loading, stale, error, updatedAt, retry } = useContent();
  const now = useNow();
  const [rawPath, go] = usePath();
  const clean = rawPath.replace(/\/+$/, "") || "/";
  const path = ROUTES.has(clean) ? clean : "/";
  const label = NAV.find(([p]) => p === path)?.[1] ?? (path === "/doctor" ? "Doctor & emergency" : path === "/wevolve" ? "WEvolve" : LABELS[path] ?? "HnM");
  useEffect(() => { document.title = path === "/" ? "HnM, MDI Gurgaon" : `${label} | HnM, MDI Gurgaon`; }, [path, label]);

  return (
    <>
      <div className="topbar"><Link to="/" go={go} className="brand"><img src="/logo-192.png" alt="" width="40" height="40" />HnM<span>MDI Gurgaon</span></Link></div>
      <nav className="tabs" aria-label="Main">
        {NAV.map(([p, text, icon]) => <Link key={p} to={p} go={go} current={p === path}><Icon name={icon} />{text}</Link>)}
      </nav>
      <main>
        {path === "/" && <Home content={content} now={now} go={go} loading={loading} error={error} retry={retry} />}
        {path === "/menu" && <MenuPage content={content} now={now} stale={stale} loading={loading} error={error} updatedAt={updatedAt} retry={retry} />}
        {path === "/order" && <OrderPage content={content} now={now} />}
        {path === "/contacts" && <ContactsPage content={content} />}
        {path === "/rules" && <RulesPage content={content} />}
        {path === "/pocs" && <POCsPage content={content} />}
        {path === "/doctor" && <DoctorPage content={content} />}
        {path === "/wevolve" && <WevolvePage content={content} />}
        {path === "/suggestions" && <SuggestionsPage />}
        {path === "/feedback" && <FeedbackPage />}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
