import { useEffect, useState } from "react";
import { useStoredFlag } from "./hooks";

interface InstallEvent extends Event { prompt(): Promise<unknown> }

// The browser can offer this before React has mounted, so listen straight away.
let pending: InstallEvent | null = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); pending = e as InstallEvent; });

const installed = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function Install() {
  const [offer, setOffer] = useState(pending);
  const [hidden, hide] = useStoredFlag("hnm-install-hidden");
  useEffect(() => {
    const ready = () => setOffer(pending);
    const done = () => { pending = null; setOffer(null); };
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("beforeinstallprompt", ready); window.removeEventListener("appinstalled", done); };
  }, []);

  if (hidden || installed() || (!offer && !isApple)) return null;
  return (
    <aside className="install">
      <div>
        <strong>Keep HnM on your home screen</strong>
        <p>{offer ? "It opens like an app and works without signal." : "In Safari, tap Share, then Add to Home Screen. It works without signal."}</p>
      </div>
      <div className="actions">
        {offer && <button className="btn" onClick={() => { void offer.prompt(); pending = null; setOffer(null); }}>Install</button>}
        <button className="btn ghost" onClick={() => hide(true)}>Not now</button>
      </div>
    </aside>
  );
}
