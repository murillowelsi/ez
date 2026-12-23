import { createContext, useContext, useEffect, useState } from "react";

const PHONE = "(max-width: 767px)";

/** The signed-in app (coach and athlete); the public site keeps its own look */
export const isAppPath = (path: string) => /^\/(admin|athlete|join|login)(\/|$)/.test(path);

/** Set by windows and confirmations: what is inside them is liquid glass on every screen size */
export const GlassUIContext = createContext(false);

/** True on phones inside the app, and in its windows: the base components draw themselves in liquid glass */
export function useGlassUI() {
  const inWindow = useContext(GlassUIContext);
  // Read straight away, so a field is not swapped for another one after it has mounted
  const [phone, setPhone] = useState(() => window.matchMedia?.(PHONE).matches ?? false);

  useEffect(() => {
    const query = window.matchMedia?.(PHONE);
    if (!query) return;
    const update = () => setPhone(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (phone || inWindow) && isAppPath(window.location.pathname);
}
