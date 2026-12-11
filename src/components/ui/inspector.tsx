"use client";
import {
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function InspectorSection({
  title,
  children,
  defaultOpen = false,
  hint,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  hint?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className="inspector-card overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="insp-head w-full text-left"
      >
        <h3 className="insp-title">{title}</h3>
        <ChevronDown
          className={cn(
            "size-4 text-[var(--muted)] transition-transform duration-300",
            open && "rotate-180",
          )}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={id}
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="insp-body">
              {hint && (
                <p className="mb-3 text-[11px] leading-relaxed text-[var(--muted)]">
                  {hint}
                </p>
              )}
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function Segmented({
  options,
  value,
  onChange,
  className,
}: {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const index = Math.max(0, options.indexOf(value));
  return (
    <div className={cn("insp-seg", className)}>
      <span
        className="insp-seg-pill"
        style={{
          left: `calc(5px + ${index} * (100% - 10px) / ${options.length})`,
          width: `calc((100% - 10px) / ${options.length})`,
        }}
      />
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
        {options.map((option) => (
          <motion.button
            key={option}
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => onChange(option)}
            className={cn(
              "relative z-10 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[.18em] transition-colors duration-300",
              value === option ? "text-[var(--foreground)]" : "text-[var(--muted)]",
            )}
          >
            {option}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export function SliderRow({
  label,
  min,
  max,
  value,
  step = 1,
  decimals = 0,
  unit = "",
  onChange,
  keyframed = false,
}: {
  label: string;
  min: number;
  max: number;
  value: number;
  step?: number;
  decimals?: number;
  unit?: string;
  onChange: (value: number) => void;
  keyframed?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [keyOn, setKeyOn] = useState(keyframed);
  const pct = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const display = decimals ? value.toFixed(decimals) : String(Math.round(value));

  function render(clientX: number) {
    const rect = track.current?.getBoundingClientRect();
    if (!rect) return;
    const next = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const raw = min + next * (max - min);
    const snapped = Math.round(raw / step) * step;
    onChange(Math.min(max, Math.max(min, snapped)));
  }

  return (
    <div className="flex items-center gap-2">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        className={cn("insp-row flex-1", dragging && "is-active")}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
          render(event.clientX);
        }}
        onPointerMove={(event) => {
          if (dragging) render(event.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          onChange(
            Math.min(
              max,
              Math.max(min, value + (event.key === "ArrowRight" ? step : -step)),
            ),
          );
        }}
      >
        <span className="w-[70px] shrink-0 font-mono text-[10px] font-semibold tracking-[.16em]">
          {label}
        </span>
        <div ref={track} className="insp-track">
          {Array.from({ length: 9 }, (_, i) => (
            <span
              key={i}
              className="insp-tick"
              style={{
                left: `${(i / 8) * 100}%`,
                height: i % 2 ? 8 : 13,
                opacity: i % 2 ? 0.5 : 0.85,
              }}
            />
          ))}
          <span className="insp-handle" style={{ left: `${pct * 100}%` }}>
            <span className="insp-grip" />
          </span>
        </div>
        <span className="w-[54px] shrink-0 text-right font-mono text-[12.5px] tabular-nums tracking-tight">
          {display}
          {unit}
        </span>
      </div>
      <button
        type="button"
        aria-label={`Keyframe ${label}`}
        aria-pressed={keyOn}
        onClick={() => setKeyOn((v) => !v)}
        className={cn("insp-kf shrink-0", keyOn && "is-on")}
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <path d="M12 4l7 8-7 8-7-8z" />
          <path
            d="M12 8.5l3.6 3.5L12 15.5 8.4 12z"
            fill="currentColor"
            stroke="none"
            opacity=".28"
          />
        </svg>
      </button>
    </div>
  );
}

export function InspectorField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-[9.5px] uppercase tracking-[.18em] text-[var(--muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}

export function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--line-soft)] bg-white/70 px-3 py-2.5">
      <div>
        <b className="block text-[11.5px] font-semibold">{label}</b>
        {description && (
          <p className="text-[10px] text-[var(--muted)]">{description}</p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-[20px] w-[34px] shrink-0 rounded-full transition-colors",
          checked ? "bg-[var(--teal)]" : "bg-[#e3e2df]",
        )}
      >
        <span
          className={cn(
            "absolute left-[3px] top-[3px] size-[14px] rounded-full bg-white shadow transition-transform",
            checked && "translate-x-[14px]",
          )}
        />
      </button>
    </div>
  );
}
