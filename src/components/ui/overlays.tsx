"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { Button } from "./primitives";
import { cn } from "@/lib/utils";
const FOCUSABLE = 'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]';
function useDialogBehavior(open: boolean, onClose: () => void, ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => ref.current?.focus(), 20);
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const nodes = ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!nodes?.length) return;
      const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { window.clearTimeout(timer); document.body.style.overflow = oldOverflow; document.removeEventListener("keydown", key); previous?.focus(); };
  }, [open, onClose, ref]);
}
export function Modal({ open, onClose, title, description, children, footer, size = "md" }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; footer?: ReactNode; size?: "sm" | "md" | "lg" | "xl" }) {
  const ref = useRef<HTMLDivElement>(null); const reduced = useReducedMotion(); useDialogBehavior(open, onClose, ref);
  if (typeof document === "undefined") return null;
  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-6xl" };
  return createPortal(<AnimatePresence>{open && <motion.div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#08070c]/65 p-4 backdrop-blur-sm" initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} exit={{ opacity: reduced ? 1 : 0 }} onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={cn("max-h-[90vh] w-full overflow-auto rounded-[22px] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-lift)] outline-none", widths[size])} initial={reduced ? false : { opacity: 0, y: 18, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduced ? { opacity: 1 } : { opacity: 0, y: 10, scale: .98 }} transition={{ duration: reduced ? 0 : .28, ease: [.22, 1, .36, 1] }}><div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[var(--line)] bg-[var(--surface)]/95 px-6 py-5 backdrop-blur"><div><h2 className="font-display text-2xl tracking-tight">{title}</h2>{description && <p className="mt-1 text-xs text-[var(--muted)]">{description}</p>}</div><Button variant="ghost" size="icon" onClick={onClose} aria-label="Close dialog"><X className="size-4" /></Button></div><div className="px-6 py-6">{children}</div>{footer && <div className="sticky bottom-0 flex justify-end gap-2 border-t border-[var(--line)] bg-[var(--surface)]/95 px-6 py-4 backdrop-blur">{footer}</div>}</motion.div></motion.div>}</AnimatePresence>, document.body);
}
export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = "Confirm", destructive = false }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; description: string; confirmLabel?: string; destructive?: boolean }) { return <Modal open={open} onClose={onClose} title={title} size="sm" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant={destructive ? "danger" : "primary"} onClick={() => { onConfirm(); onClose(); }}>{confirmLabel}</Button></>}><p className="text-sm leading-relaxed text-[var(--muted)]">{description}</p></Modal>; }
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null); const reduced = useReducedMotion(); useDialogBehavior(open, onClose, ref);
  if (typeof document === "undefined") return null;
  return createPortal(<AnimatePresence>{open && <><motion.div className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-sm" initial={{ opacity: reduced ? 1 : 0 }} animate={{ opacity: 1 }} exit={{ opacity: reduced ? 1 : 0 }} onClick={onClose} /><motion.aside ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="fixed right-0 top-0 z-[95] h-full w-[min(440px,100vw)] overflow-auto bg-[var(--surface)] p-6 shadow-2xl outline-none" initial={reduced ? false : { x: "100%" }} animate={{ x: 0 }} exit={reduced ? { x: 0 } : { x: "100%" }} transition={{ duration: reduced ? 0 : .35, ease: [.22, 1, .36, 1] }}><div className="mb-6 flex items-center justify-between"><h2 className="font-display text-2xl">{title}</h2><Button variant="ghost" size="icon" onClick={onClose} aria-label="Close drawer"><X className="size-4" /></Button></div>{children}</motion.aside></>}</AnimatePresence>, document.body);
}
