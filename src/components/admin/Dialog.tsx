"use client";
import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/** Native dialog: focus stays inside, Escape closes, the page behind cannot be reached. `close` also fires when the page itself closes it: only the visitor's own closing is reported. */
export function Dialog({ open, onClose, title, wide, children }: { open: boolean; onClose: () => void; title: string; wide?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const el = ref.current!; if (open && !el.open) el.showModal(); else if (!open && el.open) el.close(); }, [open]);
  return (
    <dialog ref={ref} className="st-dialog" data-wide={wide || undefined} aria-label={title} onClose={() => { if (open) onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      {open && <div className="st-dialog-in"><div className="mb-4 flex items-start justify-between gap-4"><h2>{title}</h2><button type="button" onClick={onClose} aria-label="Fermer" className="icon-btn -mt-1.5"><X size={20} aria-hidden /></button></div>{children}</div>}
    </dialog>
  );
}

export function Confirm({ open, title, children, action, danger, busy, error, onClose, onConfirm }: { open: boolean; title: string; children: ReactNode; action: string; danger?: boolean; busy?: boolean; error?: string; onClose: () => void; onConfirm: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <div className="text-soft">{children}</div>
      {error && <p role="alert" className="notice mt-4">{error}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} className="sbtn">Annuler</button>
        <button type="button" onClick={onConfirm} disabled={busy} className={`sbtn ${danger ? "sbtn-danger" : "sbtn-main"}`}>{action}</button>
      </div>
    </Dialog>
  );
}
