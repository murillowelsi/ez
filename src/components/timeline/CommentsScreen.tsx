import { BackButton } from "@/components/BackButton";
import { CloseButton } from "@/components/CloseButton";
import { useChatKeyboard } from "@/components/chat/useChatKeyboard";
import { isNearBottom } from "@/components/chat/chatScroll";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { useLanguage } from "@/contexts/LanguageContext";
import { useVisualViewport } from "@/hooks/useVisualViewport";
import { cn } from "@/lib/utils";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowUp, Loader2, Smile } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";

interface Props {
  onClose: () => void;
  count: number;
  /** Someone being answered: named above the field, and kept in view when the keyboard opens */
  replyingTo: { commentId: string; authorName: string } | null;
  onCancelReply: () => void;
  text: string;
  onTextChange: (text: string) => void;
  onSend: () => void;
  sending: boolean;
  placeholder: string;
  emojis: string[];
  fieldRef: RefObject<HTMLTextAreaElement | null>;
  children: ReactNode;
}

/** The field grows up to 5 lines, then scrolls inside */
const MAX_FIELD_LINES = 5;
const BAR = { tint: 1, blur: 0 } as const;

/** Comments on a phone: a whole screen that ends right above the keyboard, as in the chat (ChatWindow). */
export function CommentsScreen({ open, onClose, ...props }: Props & { open: boolean }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        {/* Covers everything while the height follows the keyboard: the feed never shows through */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-background" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 outline-hidden motion-safe:animate-in motion-safe:fade-in-0"
          // The screen itself takes the focus, so the keyboard waits for a tap on the field
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
          }}
        >
          <Screen onClose={onClose} {...props} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Screen({ onClose, count, replyingTo, onCancelReply, text, onTextChange, onSend, sending, placeholder, emojis, fieldRef, children }: Props) {
  const { t } = useLanguage();
  const tc = t.timeline.comments;
  const { keyboardOpen } = useVisualViewport();
  const screenRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [footHeight, setFootHeight] = useState(72);
  useChatKeyboard(true, screenRef, listRef, fieldRef);

  const atBottomRef = useRef(false);
  const replyId = replyingTo?.commentId;
  const replyRef = useRef(replyId);
  replyRef.current = replyId;

  // The keyboard makes the list shorter: the comment being answered, or else the end, stays in view
  useLayoutEffect(() => {
    const list = listRef.current;
    const foot = footRef.current;
    if (!list || !foot || typeof ResizeObserver === "undefined") return;
    const follow = () => {
      setFootHeight(foot.offsetHeight);
      const answered = replyRef.current && list.querySelector(`[data-comment="${CSS.escape(replyRef.current)}"]`);
      if (answered) {
        const hidden = answered.getBoundingClientRect().bottom - foot.getBoundingClientRect().top + 12;
        if (hidden > 0) list.scrollTop += hidden;
      } else if (atBottomRef.current) {
        list.scrollTop = list.scrollHeight;
      }
    };
    const ro = new ResizeObserver(follow);
    ro.observe(list);
    ro.observe(foot);
    return () => ro.disconnect();
  }, []);

  // To the end on opening and after a new comment
  useEffect(() => {
    const list = listRef.current;
    if (!count || !list) return;
    list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
    atBottomRef.current = true;
  }, [count]);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const style = getComputedStyle(field);
    const max = (parseFloat(style.lineHeight) || 22) * MAX_FIELD_LINES + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    field.style.height = "auto";
    field.style.overflowY = field.scrollHeight > max ? "auto" : "hidden";
    field.style.height = `${Math.min(field.scrollHeight, max)}px`;
  }, [text, fieldRef]);

  const canSend = !!text.trim() && !sending;
  const send = () => {
    if (!canSend) return;
    setEmojiOpen(false);
    fieldRef.current?.focus();
    onSend();
  };

  return (
    <div
      ref={screenRef}
      data-no-pull=""
      // Without focus the keyboard is on its way out: the screen is whole again at once
      style={!focused ? ({ "--app-vh": "100dvh", "--app-vv-top": "0px" } as React.CSSProperties) : undefined}
      className="absolute inset-x-0 top-0 h-(--app-vh,100dvh) translate-y-(--app-vv-top,0px) overflow-hidden bg-background motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-out"
    >
      {/* The only part that scrolls; it fades out under the header and the field */}
      <div
        ref={listRef}
        data-glass-skip=""
        onScroll={() => {
          if (listRef.current) atBottomRef.current = isNearBottom(listRef.current);
        }}
        onClick={(e) => {
          if ((e.target as Element).closest("button, a")) return;
          setEmojiOpen(false);
          fieldRef.current?.blur();
        }}
        style={{
          paddingBottom: footHeight + 12,
          "--head": "calc(env(safe-area-inset-top) + 64px)",
          maskImage: `linear-gradient(to bottom, transparent 0, transparent calc(var(--head) - 28px), #000 calc(var(--head) + 8px), #000 calc(100% - ${footHeight + 4}px), transparent calc(100% - ${Math.round(footHeight / 3)}px))`,
        } as React.CSSProperties}
        className="absolute inset-0 space-y-5 overflow-y-auto overscroll-contain px-4 pt-[calc(var(--head)+16px)]"
      >
        {children}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3 pt-[calc(env(safe-area-inset-top)+8px)] *:pointer-events-auto">
        <BackButton className="shrink-0" onClick={onClose} />
        <GlassCard {...BAR} className="glass-grey flex h-11 min-w-0 items-center gap-2 rounded-full px-5">
          <Dialog.Title className="truncate font-sans text-[15px] font-semibold">{tc.title}</Dialog.Title>
          {count > 0 && <span className="text-[13px] tabular-nums opacity-65">{count}</span>}
        </GlassCard>
        {/* As wide as the back button, so the title stays in the middle */}
        <span aria-hidden className="w-11 shrink-0" />
      </div>

      <div
        ref={footRef}
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 px-3 pt-2 *:pointer-events-auto",
          // Home-indicator gap only while the keyboard is closed
          focused && keyboardOpen ? "pb-2" : "pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        )}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <GlassCard {...BAR} className="glass-grey flex flex-col rounded-[26px] p-1.5">
            {replyingTo && (
              <div className="flex items-center gap-2 pr-1 pb-1.5 pl-3.5">
                <p className="min-w-0 flex-1 truncate text-[13px]">
                  <span className="opacity-65">{tc.replyingTo}</span> <span className="font-semibold text-primary-ink">@{replyingTo.authorName}</span>
                </p>
                <CloseButton size="sm" onMouseDown={(e: React.MouseEvent) => e.preventDefault()} onClick={onCancelReply} aria-label={tc.cancelReply} />
              </div>
            )}
            {emojiOpen && (
              <div className="flex justify-between px-1 pb-1">
                {emojis.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => onTextChange(text + emoji)}
                    aria-label={tc.addEmoji.replace("{{emoji}}", emoji)}
                    className="flex h-11 min-w-0 flex-1 items-center justify-center rounded-full text-[22px] active:bg-foreground/10"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-end gap-1">
              <textarea
                ref={fieldRef}
                name="comment"
                rows={1}
                value={text}
                onChange={(e) => onTextChange(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder={placeholder}
                aria-label={placeholder}
                enterKeyHint="enter"
                autoComplete="off"
                className="min-h-10 min-w-0 flex-1 resize-none overscroll-contain border-0 bg-transparent py-[9px] pr-1 pl-3.5 text-[16px] leading-[22px] text-inherit outline-hidden placeholder:truncate placeholder:text-current placeholder:opacity-55"
              />
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setEmojiOpen((v) => !v)}
                aria-expanded={emojiOpen}
                aria-label={tc.emojis}
                className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full outline-hidden focus-visible:ring-2 focus-visible:ring-ring", emojiOpen ? "text-primary-ink" : "opacity-65")}
              >
                <Smile className="h-[22px] w-[22px]" aria-hidden />
              </button>
              <GlassButton
                type="submit"
                material="tinted"
                pull={false}
                disabled={!canSend}
                // Keep focus (and the keyboard) on the field when tapping send
                onMouseDown={(e: React.MouseEvent) => e.preventDefault()}
                onPointerDown={(e: React.PointerEvent) => e.preventDefault()}
                aria-label={tc.send}
                icon={sending ? <Loader2 className="animate-spin" /> : <ArrowUp strokeWidth={2.6} />}
                className="w-10 !px-0 [&_svg]:!size-5 bg-primary text-primary-foreground"
              />
            </div>
          </GlassCard>
        </form>
      </div>
    </div>
  );
}
