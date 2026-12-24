/**
 * When may the app reload by itself? Never while the person could lose
 * something: a workout session, an editor, typed text or an open window.
 */
export interface ReloadContext {
  path: string;
  /** Path where the person last typed something, if any */
  typedPath: string | null;
  dialogOpen: boolean;
  /** An editor has unsaved changes (useUnsavedChangesGuard's history mark) */
  unsaved: boolean;
}

const BUSY_PATHS = [/\/session\/?$/, /\/(new|edit)\/?$/];

export const isSafeToReload = ({ path, typedPath, dialogOpen, unsaved }: ReloadContext): boolean =>
  !unsaved && !dialogOpen && typedPath !== path && !BUSY_PATHS.some((re) => re.test(path));

let typedPath: string | null = null;

export const trackTyping = () => {
  document.addEventListener("input", () => (typedPath = window.location.pathname), true);
};

export const canReloadNow = (): boolean =>
  isSafeToReload({
    path: window.location.pathname,
    typedPath,
    dialogOpen: !!document.querySelector('[role="dialog"], [role="alertdialog"]'),
    unsaved: !!window.history.state?.ezGuard,
  });
