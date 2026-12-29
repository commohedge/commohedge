import { useEffect, useRef, type ReactNode } from "react";

interface ChatHistoryDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

export function ChatHistoryDrawer({ open, onOpenChange, children }: ChatHistoryDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const closeDrawer = () => {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
    };

    const onClosed = () => {
      if (!dialog.open) return;
      dialog.close();
      onOpenChange(false);
    };

    const visibleThreshold = 1 / window.innerWidth;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold) onClosed();
      },
      { root: dialog, threshold: [visibleThreshold, 1] },
    );
    observer.observe(sheet);

    const onClick = (event: MouseEvent) => {
      if (!sheet.contains(event.target as Node)) closeDrawer();
    };
    const onCancel = (event: Event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    };
    const onScroll = () => {
      if (CSS.supports("animation-timeline: scroll()")) return;
      const width = sheet.offsetWidth || 1;
      const ratio = 1 - scroller.scrollLeft / width;
      dialog.style.setProperty("--drawer-backdrop", String(Math.min(1, Math.max(0, ratio))));
    };

    dialog.addEventListener("click", onClick);
    dialog.addEventListener("cancel", onCancel);
    scroller.addEventListener("scroll", onScroll);

    return () => {
      observer.disconnect();
      dialog.removeEventListener("click", onClick);
      dialog.removeEventListener("cancel", onCancel);
      scroller.removeEventListener("scroll", onScroll);
    };
  }, [onOpenChange]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller) return;

    let cancelled = false;
    const openDrawer = async () => {
      if (!dialog.open) dialog.showModal();
      if (!CSS.supports("scroll-initial-target", "nearest")) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: "instant" });
        await new Promise<void>((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        });
      }
      if (!cancelled && openRef.current) scroller.scrollTo({ left: 0, behavior: "auto" });
    };

    if (open) {
      void openDrawer();
    } else if (dialog.open) {
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: "auto" });
    }

    return () => {
      cancelled = true;
    };
  }, [open]);

  return (
    <dialog ref={dialogRef} id="chat-history-drawer" className="chat-history-drawer" aria-label="Chat history">
      <div ref={scrollerRef} className="chat-history-drawer__scroller">
        <div ref={sheetRef} className="chat-history-drawer__sheet">
          <div className="flex items-center justify-end px-3 py-2">
            <button
              type="button"
              autoFocus
              aria-label="Close history"
              className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
              onClick={() => scrollerRef.current?.scrollTo({ left: scrollerRef.current.offsetWidth, behavior: "auto" })}
            >
              Close
            </button>
          </div>
          {children}
        </div>
      </div>
    </dialog>
  );
}
