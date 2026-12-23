import { useEffect, useState } from "react";

const PHONE = "(max-width: 767px)";

/** The signed-in app (coach and athlete); the public site keeps its own look */
export const isAppPath = (path: string) => /^\/(admin|athlete|join|login)(\/|$)/.test(path);

/** True on phones inside the app: the base components draw themselves in liquid glass */
export function useGlassUI() {
  // Read straight away, so a field is not swapped for another one after it has mounted
  const [phone, setPhone] = useState(() => window.matchMedia?.(PHONE).matches ?? false);

  useEffect(() => {
    const query = window.matchMedia?.(PHONE);
    if (!query) return;
    const update = () => setPhone(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return phone && isAppPath(window.location.pathname);
}
