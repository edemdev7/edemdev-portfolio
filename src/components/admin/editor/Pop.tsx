"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * A button and its panel, shown above everything by the browser itself: Escape and a click outside close it, and the
 * scrolling toolbar cannot cut it. Pressing the button never takes the cursor out of the text.
 */
export function Pop({ label, icon, children, wide, active, text }: { label: string; icon: ReactNode; text?: string; wide?: boolean; active?: boolean; children: (close: () => void) => ReactNode }) {
  const id = useId(), panel = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const byKeyboard = useRef(false);
  useEffect(() => {
    if (!open) return;
    // The text keeps the cursor, and swallows Escape before the browser can close the panel.
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); panel.current?.hidePopover(); } };
    if (byKeyboard.current) panel.current?.querySelector<HTMLElement>("button, input")?.focus();
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [open]);
  const place = () => {
    const b = button.current!.getBoundingClientRect(), el = panel.current!, width = el.offsetWidth, height = el.offsetHeight;
    el.style.left = `${Math.max(8, Math.min(b.left, window.innerWidth - width - 8))}px`;
    const below = b.bottom + 6;
    el.style.top = `${below + height > window.innerHeight - 8 ? Math.max(8, Math.min(below, window.innerHeight - height - 8)) : below}px`;
  };
  return (
    <>
      <button ref={button} type="button" className="tb" data-text={text ? true : undefined} popoverTarget={id} aria-label={!text || text === label ? label : `${label} : ${text}`} title={label} aria-expanded={open} aria-pressed={active} onMouseDown={(e) => e.preventDefault()} onClick={(e) => { byKeyboard.current = e.detail === 0; }}>{icon}{text && <span>{text}</span>}</button>
      <div ref={panel} id={id} popover="auto" className="pop" data-wide={wide || undefined} role="group" aria-label={label} onToggle={(e) => { const on = e.newState === "open"; setOpen(on); if (on) requestAnimationFrame(place); }}>
        {open && children(() => panel.current?.hidePopover())}
      </div>
    </>
  );
}
