/**
 * ResponsiveModal
 * - Desktop (md+): centred modal of liquid glass
 * - Mobile: Drawer sliding from the bottom (swipeable)
 *
 * Usage:
 *   <ResponsiveModal open={open} onOpenChange={setOpen} title="My Title">
 *     {children}
 *   </ResponsiveModal>
 */
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import * as Dialog from "@radix-ui/react-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ResponsiveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** Extra className for the panel (e.g. "sm:w-[600px]") */
  className?: string;
  /** Replaces the default padded, scrolling body wrapper's classes */
  bodyClassName?: string;
  /** Pinned below the body (e.g. a Done button) */
  footer?: ReactNode;
  /** Mobile: take the full 90dvh instead of hugging the content */
  fullHeight?: boolean;
  children: ReactNode;
}

export function ResponsiveModal({
  open,
  onOpenChange,
  title,
  description,
  className,
  bodyClassName,
  footer,
  fullHeight,
  children,
}: ResponsiveModalProps) {
  const isMobile = useIsMobile();
  const { t } = useLanguage();
  const body = cn("min-h-0", bodyClassName ?? "px-4 pb-6 overflow-y-auto flex-1");
  // A body that lays itself out (its own scrolling list) needs a height to fill
  const tall = fullHeight || !!bodyClassName;
  // Visible close next to the title — swipe/backdrop alone isn't discoverable
  const closeClass =
    "-mr-2 -mt-2 h-10 w-10 shrink-0 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-accent transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
  const footerNode = footer && (
    <div className="shrink-0 border-t border-border/50 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
  );

  if (isMobile) {
    // Note: `repositionInputs` (vaul default = true) is what enables vaul's
    // `preventScrollMobileSafari` helper, which uses the `translateY(-2000px)`
    // trick to stop iOS Safari from auto-scrolling the layout viewport when an
    // input inside a fixed-position drawer gains focus. Without it, focusing
    // the textarea launches the whole drawer off-screen. `shouldScaleBackground`
    // is left disabled because its body-transform conflicts with Radix Select's
    // scroll-lock toggles inside the drawer.
    return (
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        shouldScaleBackground={false}
      >
        <DrawerContent direction="bottom" className={cn("max-h-[90dvh] flex flex-col", fullHeight && "h-[90dvh]")}>
          <DrawerHeader className="text-left shrink-0 flex flex-row items-start gap-2 space-y-0">
            <div className="grid gap-1.5 flex-1 min-w-0">
              <DrawerTitle>{title}</DrawerTitle>
              {description && <DrawerDescription>{description}</DrawerDescription>}
            </div>
            <DrawerClose asChild>
              <Button type="button" variant="ghost" size="icon" className="-mt-1 rounded-full" aria-label={t.common.close}>
                <X className="h-5 w-5" />
              </Button>
            </DrawerClose>
          </DrawerHeader>
          <div className={body}>{children}</div>
          {footerNode}
        </DrawerContent>
      </Drawer>
    );
  }

  // Radix, not the kit's GlassDialog: that one opens above everything, which would hide the
  // selects and date pickers these forms open
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay data-glass-skip="" className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          data-glass-skip=""
          {...(!description && { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-0 z-50 m-auto flex h-fit w-[min(44rem,calc(100%-2rem))] min-w-[min(44rem,calc(100%-2rem))] flex-col outline-hidden data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            tall && "h-[min(52rem,calc(100dvh-3rem))]",
            className
          )}
        >
          <GlassCard tint={0.92} blur={24} className="flex h-full max-h-[calc(100dvh-3rem)] min-h-0 flex-col rounded-[28px] pt-1">
            <div className="flex shrink-0 items-start gap-2 p-4">
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Dialog.Title className="text-lg font-semibold leading-none tracking-tight">{title}</Dialog.Title>
                {description && <Dialog.Description className="text-sm text-muted-foreground">{description}</Dialog.Description>}
              </div>
              <Dialog.Close className={closeClass} aria-label={t.common.close}>
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
            <div className={body}>{children}</div>
            {footerNode}
          </GlassCard>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
