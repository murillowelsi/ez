import { toast as glassToast } from "@/components/liquid-glass/glass-toast";

type ToastOptions = {
  title: string;
  description?: string;
  /** "destructive": something failed. Left out: it worked. */
  variant?: "default" | "destructive";
  /** For news that is neither a success nor an error */
  type?: "info" | "warning";
  /** How long it shows (ms) */
  duration?: number;
  /** One button, like Undo */
  action?: { label: string; onClick: () => void };
};

const DURATION = { success: 4000, info: 4000, warning: 6000, error: 6000 };

/**
 * The app's only way to show a notice: the liquid glass toast, drawn by AppToaster (App.tsx).
 * The same notice again is shown once, in front, with its time started again.
 */
export function toast({ title, description, variant, type, duration, action }: ToastOptions) {
  const kind = variant === "destructive" ? "error" : (type ?? "success");
  const queue = glassToast.toasts();
  const same = action ? undefined : queue.find((q) => !q.action && q.type === kind && q.title === title && q.description === description);
  // Behind newer ones nobody would see it change: it comes in again instead
  if (same && same !== queue[0]) glassToast.dismiss(same.id);
  return glassToast({
    id: same && same === queue[0] ? same.id : undefined,
    title,
    description,
    type: kind,
    duration: duration ?? (action ? 6000 : DURATION[kind]),
    action: action && { label: action.label, onAction: () => action.onClick() },
  });
}

const api = { toast };

export function useToast() {
  return api;
}

/** For windows: a press on a notice is no press outside the window, so it stays open */
export function ignoreToastPress(event: { target: EventTarget | null; preventDefault: () => void; detail?: { originalEvent?: Event } }) {
  const target = event.detail?.originalEvent?.target ?? event.target;
  if (target instanceof Element && target.closest('[data-slot="toast-region"]')) event.preventDefault();
}
