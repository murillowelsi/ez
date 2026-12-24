import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** What is wrong with a field, right below it. Forms use `noValidate`, so the browser never draws its own bubble. */
export const FieldError = ({ id, children, className }: { id: string; children?: string | null; className?: string }) =>
  children ? (
    <p id={id} role="alert" className={cn("flex items-start gap-2 px-4 text-sm font-medium text-destructive-ink", className)}>
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  ) : null;
