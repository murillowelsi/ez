/**
 * ResponsiveConfirm: every yes/no question of the app.
 * - Desktop (md+): centred panel; Phone: sheet from the bottom
 * No X: Cancel is the way out. Only a question with a second answer (`alternative`) has the X, in
 * the place of Cancel, so there are never more than two buttons. The rules are in docs/design/sheets-and-dialogs.md.
 *
 * Usage:
 *   <ResponsiveConfirm
 *     open={open}
 *     onOpenChange={setOpen}
 *     title="Delete Item"
 *     description="This cannot be undone."
 *     confirmLabel="Delete"
 *     destructive
 *     loading={deleting}
 *     onConfirm={handleDelete}
 *   />
 */
import { CloseButton } from "@/components/CloseButton";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { ModalActions } from "@/components/ui/modal-actions";
import { GlassCard } from "@/components/liquid-glass/glass-card";
import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { useIsMobile } from "@/hooks/use-mobile";
import { GlassUIContext } from "@/hooks/use-glass-ui";
import { Loader2 } from "lucide-react";
import { ReactNode } from "react";
import { useLanguage } from "@/contexts/LanguageContext";

interface ResponsiveConfirmProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  /** A second way out that is not Cancel (e.g. "Discard" next to "Keep") */
  alternative?: { label: string; onClick: () => void; destructive?: boolean };
  destructive?: boolean;
  loading?: boolean;
  /** Phone: the sheet has finished opening or closing */
  onAnimationEnd?: (open: boolean) => void;
}

export function ResponsiveConfirm({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  alternative,
  destructive = false,
  loading = false,
  onAnimationEnd,
}: ResponsiveConfirmProps) {
  const isMobile = useIsMobile();
  // Default labels follow the app language (callers rarely pass them)
  const { t } = useLanguage();

  const actions = (
    <ModalActions className="mt-5">
      {alternative ? (
        <Button
          type="button"
          variant="outline"
          className={alternative.destructive ? "!text-destructive dark:!text-red-400" : undefined}
          onClick={alternative.onClick}
          disabled={loading}
        >
          {alternative.label}
        </Button>
      ) : (
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
          {cancelLabel ?? t.common.cancel}
        </Button>
      )}
      <Button type="button" variant={destructive ? "destructive" : "default"} onClick={onConfirm} disabled={loading}>
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {confirmLabel ?? t.common.confirm}
      </Button>
    </ModalActions>
  );

  const close = alternative && (
    <CloseButton className="shrink-0" onClick={() => onOpenChange(false)} disabled={loading} aria-label={cancelLabel ?? t.common.cancel} />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} onAnimationEnd={onAnimationEnd} shouldScaleBackground={false}>
        <DrawerContent>
          <GlassUIContext.Provider value={true}>
            <div className="p-4 pb-5">
              <div className="flex items-center justify-between gap-3">
                <DrawerTitle className="leading-snug">{title}</DrawerTitle>
                {close}
              </div>
              <DrawerDescription className="mt-1.5">{description}</DrawerDescription>
              {actions}
            </div>
          </GlassUIContext.Provider>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay data-glass-skip="" className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content
          data-glass-skip=""
          className="fixed inset-0 z-50 m-auto h-fit w-[min(28rem,calc(100%-2rem))] outline-hidden data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <GlassUIContext.Provider value={true}>
            <GlassCard tint={0.92} blur={24} className="rounded-[28px] p-5">
              <div className="flex items-center justify-between gap-3">
                <AlertDialog.Title className="text-lg font-semibold leading-snug tracking-tight">{title}</AlertDialog.Title>
                {close}
              </div>
              <AlertDialog.Description className="mt-1.5 text-sm text-muted-foreground">{description}</AlertDialog.Description>
              {actions}
            </GlassCard>
          </GlassUIContext.Provider>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
