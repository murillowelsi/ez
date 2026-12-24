/** The signed-in app (coach and athlete); the public site keeps its own look */
export const isAppPath = (path: string) => /^\/(admin|athlete|join|login)(\/|$)/.test(path);

/** True in the app: the base components draw themselves in liquid glass. Safe outside the router too. */
export const useGlassUI = () => isAppPath(window.location.pathname);
