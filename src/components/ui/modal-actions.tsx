import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The buttons that end a window or a confirmation. Write the main action last: it sits on the
 * right, or on top when the labels are too long to share a line. One button takes the full width.
 */
export function ModalActions({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap-reverse gap-2 [&>button]:!h-11 [&>button]:!flex-[1_1_8.5rem]", className)}>{children}</div>;
}
