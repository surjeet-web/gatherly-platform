"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * BottomSheet — v16 T3 organism (plan §5 / SH01–SH14).
 * Completes a short task without losing the parent surface.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  detent = "content",
  showHandle = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  detent?: "content" | "half" | "large";
  showHandle?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => panelRef.current?.focus(), 30);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", onKey);
      previous?.focus();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  const heights = {
    content: "max-h-[92dvh]",
    half: "h-[52dvh]",
    large: "h-[88dvh]",
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[120] flex items-end justify-center">
          <motion.div
            className="absolute inset-0 bg-[#1b1b1b]/45 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 500) onClose();
            }}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 36 }}
            className={cn(
              "relative flex w-full max-w-[560px] flex-col overflow-hidden rounded-t-[24px] bg-[#f6f6f4] shadow-[0_-18px_60px_rgba(0,0,0,.35)] outline-none",
              heights[detent],
            )}
          >
            {showHandle && (
              <div className="flex justify-center pb-1 pt-2.5" aria-hidden>
                <span className="h-1 w-10 rounded-full bg-[#cfcfca]" />
              </div>
            )}
            <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-1">
              <div>
                <h2 className="text-[18px] font-normal tracking-[-.01em]">
                  {title}
                </h2>
                {description && (
                  <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">
                    {description}
                  </p>
                )}
              </div>
              <button
                className="ds-icon-btn"
                aria-label="Close sheet"
                onClick={onClose}
              >
                <X className="size-3.5" />
              </button>
            </div>
            <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 pb-4">
              {children}
            </div>
            {footer && (
              <div className="flex items-center justify-end gap-2 border-t border-[#e2e2de] bg-[#f6f6f4] px-5 py-3">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
