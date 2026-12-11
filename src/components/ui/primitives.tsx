"use client";
import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";
import { cn, initials } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "lime" | "dark" | "amber";
type Size = "sm" | "md" | "lg" | "icon";
const variants: Record<Variant, string> = {
  primary:
    "bg-[#111111] text-white hover:brightness-125 shadow-[0_10px_24px_-14px_rgba(17,17,17,.6)]",
  secondary:
    "bg-white/60 text-[#222222] border border-[rgba(0,0,0,.08)] hover:bg-white",
  ghost:
    "bg-transparent text-[var(--muted)] hover:bg-[rgba(255,255,255,.7)] hover:text-[var(--foreground)]",
  danger:
    "bg-[#f6cfc4] text-[#8f2f1d] hover:bg-[#f3bfb3]",
  lime: "bg-[var(--lime)] text-[#1b1b1b] hover:brightness-[1.03]",
  dark: "bg-[#111111] text-white hover:brightness-125",
  amber:
    "bg-[#f6dfb3] text-[#7a5410] hover:bg-[#f0d291]",
};
const sizes: Record<Size, string> = {
  sm: "min-h-8 px-3.5 py-1.5 text-[11.5px] rounded-full",
  md: "min-h-9 px-4 py-2 text-[12px] rounded-full",
  lg: "min-h-11 px-6 py-2.5 text-[12.5px] rounded-full",
  icon: "size-[30px] p-0 rounded-full",
};
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { className, variant = "primary", size = "md", loading, icon, children, disabled, ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          "inline-flex items-center justify-center gap-1.5 font-medium transition-all duration-200 active:scale-[.97] disabled:translate-y-0",
          variants[variant],
          sizes[size],
          className,
        )}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? <LoaderCircle className="size-4 animate-spin" /> : icon}
        {children}
      </button>
    );
  },
);
export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[rgba(255,255,255,.65)] bg-[rgba(255,255,255,.72)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-5 flex items-start justify-between gap-4", className)}>
      <div>
        <h2 className="text-[16px] font-normal tracking-[-.01em] text-[var(--foreground)]">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-[12px] text-[var(--muted)]">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}
export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber" | "purple" | "red" | "dark" | "teal";
  className?: string;
}) {
  const tones = {
    neutral: "bg-[rgba(0,0,0,.05)] text-[#555555]",
    green: "bg-[#d8efc3] text-[#2f5216]",
    teal: "bg-[#cfe2df] text-[#235855]",
    amber: "bg-[#f6dfb3] text-[#7a5410]",
    purple: "bg-[#ece5fb] text-[#5b4a8a]",
    red: "bg-[#f6cfc4] text-[#8f2f1d]",
    dark: "bg-[#111111] text-[var(--lime)]",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium tracking-[.02em]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
const avatarTones = [
  "bg-[#dcf0ee] text-[#245957]",
  "bg-[#fdf1d8] text-[#8a5b10]",
  "bg-[#ece5fb] text-[#5b4a8a]",
  "bg-[#fbe9e5] text-[#a33a25]",
  "bg-[#e4ecf7] text-[#34557a]",
];
export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const sizes = {
    sm: "size-8 text-[10px]",
    md: "size-10 text-xs",
    lg: "size-14 text-sm",
    xl: "size-20 text-lg",
  };
  const tone =
    avatarTones[
      Math.abs(name.split("").reduce((n, c) => n + c.charCodeAt(0), 0)) %
        avatarTones.length
    ];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-bold",
        tone,
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(function Input({ className, invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        "min-h-10 w-full rounded-t-lg border-b-2 border-transparent bg-[rgba(255,255,255,.55)] px-1 py-2 text-[13px] text-[var(--foreground)] shadow-[inset_0_-1px_0_#d8d8d3] outline-none transition placeholder:text-[color-mix(in_srgb,var(--muted)_70%,transparent)] focus:shadow-[inset_0_-2px_0_var(--teal-dark)] focus:bg-white",
        invalid &&
          "shadow-[inset_0_-2px_0_var(--danger)] bg-[#fbeee9]",
        className,
      )}
      {...props}
    />
  );
});
export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        "min-h-24 w-full resize-y rounded-xl border border-[var(--line)] bg-[rgba(255,255,255,.65)] px-3.5 py-2.5 text-[13px] outline-none transition focus:border-[var(--teal)] focus:ring-4 focus:ring-[rgba(94,156,151,.12)] focus:bg-white",
        invalid && "border-[var(--danger)]",
        className,
      )}
      {...props}
    />
  );
});
export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(
        "min-h-10 rounded-t-lg border-b-2 border-transparent bg-[rgba(255,255,255,.55)] px-1 py-2 text-[13px] shadow-[inset_0_-1px_0_#d8d8d3] outline-none focus:shadow-[inset_0_-2px_0_var(--teal-dark)] focus:bg-white",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});
export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-[11.5px] font-semibold text-[var(--foreground)]">
        {label}
        {required && <span className="ml-1 text-[var(--danger)]">*</span>}
      </span>
      {children}
      {error ? (
        <span className="text-[11px] text-[var(--danger)]">{error}</span>
      ) : hint ? (
        <span className="text-[11px] text-[var(--muted)]">{hint}</span>
      ) : null}
    </label>
  );
}
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors",
        checked ? "bg-[var(--teal-dark)]" : "bg-[#cfcfca]",
      )}
    >
      <span
        className={cn(
          "absolute left-[3px] top-[3px] size-4 rounded-full bg-white shadow transition-transform",
          checked && "translate-x-4",
        )}
      />
    </button>
  );
}
export function Checkbox({
  label,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className="flex min-h-11 items-center gap-2.5 text-xs text-[var(--muted)]">
      <input type="checkbox" className="size-4 accent-[var(--teal)]" {...props} />
      <span>{label}</span>
    </label>
  );
}
export function Progress({
  value,
  max = 100,
  tone = "purple",
  className,
}: {
  value: number;
  max?: number;
  tone?: "purple" | "green" | "amber" | "teal";
  className?: string;
}) {
  const percent = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      className={cn(
        "h-1.5 w-full overflow-hidden rounded-full bg-[#ecebe7]",
        className,
      )}
      role="progressbar"
      aria-valuenow={value}
      aria-valuemax={max}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-700",
          (tone === "purple" || tone === "teal") && "bg-[var(--teal)]",
          tone === "green" && "bg-[var(--mint)]",
          tone === "amber" && "bg-[var(--amber)]",
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
