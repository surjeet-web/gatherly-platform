"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
export function Tabs({
  items,
  active,
  onChange,
  className,
}: {
  items: { label: string; value: string; count?: number }[];
  active: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "scroll-area flex w-fit max-w-full gap-1.5 overflow-x-auto py-0.5",
        className,
      )}
      role="tablist"
    >
      {items.map((item) => (
        <button
          key={item.value}
          role="tab"
          aria-selected={active === item.value}
          onClick={() => onChange(item.value)}
          className={cn(
            "flex min-h-8 shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-[11.5px] font-normal transition-all duration-300",
            active === item.value
              ? "border-[#111111] bg-[#111111] text-white"
              : "border-[rgba(0,0,0,.08)] text-[#777777] hover:bg-[rgba(255,255,255,.65)] hover:text-[var(--foreground)]",
          )}
        >
          {item.label}
          {item.count !== undefined && (
            <span className="rounded-full bg-[rgba(35,35,42,.06)] px-1.5 py-0.5 font-mono text-[9px]">
              {item.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
export function Breadcrumbs({
  items,
}: {
  items: { label: string; href?: string }[];
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-4 flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--muted)]"
    >
      {items.map((item, i) => (
        <span key={i} className="flex items-center gap-2">
          {item.href ? (
            <Link href={item.href} className="hover:text-[var(--foreground)]">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-[var(--foreground)]">
              {item.label}
            </span>
          )}
          {i < items.length - 1 && <span aria-hidden="true">/</span>}
        </span>
      ))}
    </nav>
  );
}
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="mb-2 font-mono text-[10px] uppercase tracking-[.32em] text-[var(--muted)]">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[24px] font-normal leading-[1.1] tracking-[-.015em] text-[var(--foreground)] sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-[13px] text-[var(--muted)]">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  const total = Math.max(1, pages);
  const visible = Array.from({ length: Math.min(total, 5) }, (_, i) => {
    if (total <= 5) return i + 1;
    if (page <= 3) return i + 1;
    if (page >= total - 2) return total - 4 + i;
    return page - 2 + i;
  });
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
      <span className="text-[12px] text-[var(--muted)]">
        Page {page} of {total}
      </span>
      <div className="flex gap-1">
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page === 1}
          aria-label="Previous page"
          className="grid size-9 place-items-center rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40"
        >
          <ChevronLeft className="size-3.5" />
        </button>
        {visible.map((p) => (
          <button
            key={p}
            onClick={() => onChange(p)}
            className={cn(
              "size-9 rounded-lg text-[12px] font-semibold",
              p === page
                ? "bg-[var(--ink-900)] text-white"
                : "border border-[var(--line)] text-[var(--muted)] hover:text-[var(--foreground)]",
            )}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => onChange(Math.min(total, page + 1))}
          disabled={page === total}
          aria-label="Next page"
          className="grid size-9 place-items-center rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40"
        >
          <ChevronRight className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
