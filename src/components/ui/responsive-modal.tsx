/**
 * ResponsiveModal: every window of the app (form, list, details).
 * - Desktop (md+): centred panel of liquid glass
 * - Phone: sheet from the bottom (swipeable)
 * Both have the title on the left and the X on the right. The rules are in
 * docs/design/sheets-and-dialogs.md.
 *
 * Usage:
 *   <ResponsiveModal open={open} onOpenChange={setOpen} title="My Title" size="sm">
 *     {children}
 *   </ResponsiveModal>
 */
import { CloseButton } from "@/components/CloseButton";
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
import { ignoreToastPress } from "@/hooks/use-toast";
import { ReactNode, createContext, useContext } from "react";
import { cn } from "@/lib/utils";

const InWindow = createContext(false);

/** True inside a window: what opens from there must not be a second one on top */
export const useInWindow = () => useContext(InWindow);

/** Desktop widths; a phone sheet is always as wide as the screen */
const WIDTHS = {
  /** A few options or one or two fields */
  sm: "w-[min(28rem,calc(100%-2rem))]",
  /** Forms, lists and pickers */
  md: "w-[min(36rem,calc(100%-2rem))]",
  /** Details to read */
  lg: "w-[min(44rem,calc(100%-2rem))]",
  /** Two columns side by side */
  xl: "w-[min(56rem,calc(100%-2rem))]",
};

interface ResponsiveModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  size?: keyof typeof WIDTHS;
  /** Extra className for the desktop panel */
  className?: string;
  /** Replaces the default padded, scrolling body wrapper's classes */
  bodyClassName?: string;
  /** Pinned below the body (e.g. ModalActions) */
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
  size = "md",
  className,
  bodyClassName,
  footer,
  fullHeight,
  children,
}: ResponsiveModalProps) {
  const isMobile = useIsMobile();
  const body = cn("min-h-0", bodyClassName ?? "px-4 pb-6 overflow-y-auto flex-1");
  // A body that lays itself out (its own scrolling list) needs a height to fill
  const tall = fullHeight || !!bodyClassName;
  const footerNode = footer && (
    <div data-glass-layer="" className="shrink-0 border-t border-border/50 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"><InWindow.Provider value>{footer}</InWindow.Provider></div>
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
        <DrawerContent
          direction="bottom"
          {...(!description && { "aria-describedby": undefined })}
          className={cn("max-h-[90dvh] flex flex-col", fullHeight && "h-[90dvh]")}
        >
          <DrawerHeader data-glass-layer="" className="flex shrink-0 flex-row items-center gap-3 space-y-0 pb-3 text-left">
            <div className="grid min-w-0 flex-1 gap-1.5">
              <DrawerTitle className="truncate leading-snug">{title}</DrawerTitle>
              {description && <DrawerDescription>{description}</DrawerDescription>}
            </div>
            <DrawerClose asChild>
              <CloseButton className="self-start" />
            </DrawerClose>
          </DrawerHeader>
          <div className={body}><InWindow.Provider value>{children}</InWindow.Provider></div>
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
          onInteractOutside={ignoreToastPress}
          {...(!description && { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-0 z-50 m-auto flex h-fit flex-col outline-hidden data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            WIDTHS[size],
            tall && "h-[min(52rem,calc(100dvh-3rem))]",
            className
          )}
        >
          <GlassCard tint={0.97} blur={24} className="glass-tone flex h-full max-h-[calc(100dvh-3rem)] min-h-0 flex-col rounded-[28px]">
            <div data-glass-layer="" className="flex shrink-0 items-center gap-3 p-4 pb-3">
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Dialog.Title className="truncate text-lg font-semibold leading-snug tracking-tight">{title}</Dialog.Title>
                {description && <Dialog.Description className="text-sm text-muted-foreground">{description}</Dialog.Description>}
              </div>
              <Dialog.Close asChild>
                <CloseButton className="self-start" />
              </Dialog.Close>
            </div>
            <div className={body}><InWindow.Provider value>{children}</InWindow.Provider></div>
            {footerNode}
          </GlassCard>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
