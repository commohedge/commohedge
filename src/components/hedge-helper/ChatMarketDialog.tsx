import { useEffect, useRef, type ReactNode } from "react";

interface ChatMarketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}

export function ChatMarketDialog({ open, onOpenChange, children }: ChatMarketDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      id="hedge-market-dialog"
      className="hedge-market-dialog"
      aria-labelledby="hedge-market-title"
      onClose={() => onOpenChange(false)}
    >
      <div className="hedge-market-dialog__bar">
        <h1 id="hedge-market-title">Market data</h1>
        <button type="button" onClick={() => dialogRef.current?.close()}>
          Close
        </button>
      </div>
      <div className="hedge-market-dialog__body">{children}</div>
    </dialog>
  );
}
