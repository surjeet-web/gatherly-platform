"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  CalendarDays,
  CircleDot,
  FileText,
  Maximize2,
  MapPin,
  Settings,
  Tag,
  User,
  Users,
  X,
} from "lucide-react";
import type { EventItem } from "@/lib/types";
import { Breadcrumbs } from "@/components/ui/navigation";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

const tabs = [
  ["", "Overview"],
  ["landing", "Landing page"],
  ["form", "Registration form"],
  ["tickets", "Tickets"],
  ["participants", "Participants"],
  ["settings", "Settings"],
];

export function EventShell({
  event,
  children,
}: {
  event: EventItem;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const current = pathname.split("/")[3] || "";
  return (
    <div>
      <Breadcrumbs
        items={[{ label: "Events", href: "/events" }, { label: event.name }]}
      />

      <section className="surface overflow-hidden">
        <div className="px-5 pb-6 pt-5 sm:px-7">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-[var(--line-soft)] text-[var(--muted)]">
                <Maximize2 className="size-3.5" />
              </span>
              <div className="min-w-0 text-[12.5px]">
                <span className="text-[var(--muted)]">Events / </span>
                <span className="truncate font-semibold">{event.name}</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href={`/e/${event.slug}`}
                target="_blank"
                aria-label="Open public page"
                className="grid size-9 place-items-center rounded-lg border border-[var(--line-soft)] text-[var(--muted)] transition hover:text-[var(--foreground)]"
              >
                <ArrowUpRight className="size-4" />
              </a>
              <Link
                href={`/events/${event.id}/settings`}
                aria-label="Event settings"
                className="grid size-9 place-items-center rounded-lg border border-[var(--line-soft)] text-[var(--muted)] transition hover:text-[var(--foreground)]"
              >
                <Settings className="size-4" />
              </Link>
              <Link
                href="/events"
                aria-label="Close event"
                className="grid size-9 place-items-center rounded-lg border border-[var(--line-soft)] text-[var(--muted)] transition hover:text-[var(--foreground)]"
              >
                <X className="size-4" />
              </Link>
            </div>
          </div>

          <h1 className="mt-5 text-[27px] font-extrabold leading-tight tracking-[-.025em] sm:text-[32px]">
            {event.name}
          </h1>

          <dl className="mt-6 grid gap-y-4 text-[13px] sm:grid-cols-[112px_1fr] sm:items-center">
            <dt className="flex items-center gap-2 text-[var(--muted)]">
              <CircleDot className="size-3.5" /> Status
            </dt>
            <dd>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-[4px] text-[12px] font-medium",
                  event.status === "PUBLISHED"
                    ? "bg-[#fdf1d8] text-[#916012]"
                    : event.status === "DRAFT"
                      ? "bg-[#ece5fb] text-[#5b4a8a]"
                      : "bg-[#fbe9e5] text-[#a33a25]",
                )}
              >
                <span
                  className="size-1.5 rounded-full"
                  style={{
                    background:
                      event.status === "PUBLISHED"
                        ? "#e2a83c"
                        : event.status === "DRAFT"
                          ? "#b9a6ea"
                          : "#e2563f",
                  }}
                />
                {event.status === "PUBLISHED"
                  ? "Live"
                  : event.status === "DRAFT"
                    ? "Draft"
                    : "Cancelled"}
              </span>
            </dd>

            <dt className="flex items-center gap-2 text-[var(--muted)]">
              <User className="size-3.5" /> Organizer
            </dt>
            <dd className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-2 py-1">
                <span className="grid size-6 place-items-center rounded bg-[var(--ink-900)] text-[10px] text-white">
                  {event.organizerName.slice(0, 1)}
                </span>
                {event.organizerName}
              </span>
              <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-2 py-1">
                <span className="grid size-6 place-items-center rounded-full bg-[#fbe9e5] text-[10px]">
                  A
                </span>
                Avery Morgan
              </span>
            </dd>

            <dt className="flex items-center gap-2 text-[var(--muted)]">
              <CalendarDays className="size-3.5" /> Date
            </dt>
            <dd className="flex flex-wrap items-center gap-2">
              <span>{formatDate(event.date)}</span>
              <span className="text-[var(--muted)]">→</span>
              <span>
                {event.startTime}–{event.endTime}
              </span>
            </dd>

            <dt className="flex items-center gap-2 text-[var(--muted)]">
              <Tag className="size-3.5" /> Tags
            </dt>
            <dd className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#fbe9e5] px-2.5 py-1 text-[12px] font-medium text-[#991b1b]">
                {event.category}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#dcf0ee] px-2.5 py-1 text-[12px] font-medium text-[#245957]">
                {event.mode === "OFFLINE" ? "In person" : "Online"}
              </span>
            </dd>

            <dt className="flex items-center gap-2 text-[var(--muted)]">
              <MapPin className="size-3.5" /> Venue
            </dt>
            <dd className="text-[12.5px]">{event.venue}</dd>

            <dt className="flex items-center gap-2 text-[var(--muted)]">
              <Users className="size-3.5" /> Capacity
            </dt>
            <dd className="text-[12.5px]">
              {event.capacity} seats · {event.tickets.length} ticket categories ·{" "}
              {event.registrationOpen ? "registration open" : "registration paused"}
            </dd>
          </dl>

          <div className="mt-4 flex gap-3 rounded-xl border border-[var(--line-soft)] p-4 text-[12.5px] leading-[1.65] text-[#4a4a4a]">
            <FileText className="mt-0.5 size-4 shrink-0 text-[var(--muted)]" />
            <p>{event.description}</p>
          </div>
        </div>

        <EventProcessBar event={event} current={current} />

        <nav
          className="scroll-area flex gap-1.5 overflow-x-auto px-5 py-3 sm:px-7"
          role="tablist"
        >
          {tabs.map(([slug, label]) => (
            <Link
              key={slug}
              role="tab"
              aria-selected={current === slug}
              href={`/events/${event.id}${slug ? `/${slug}` : ""}`}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-[11.5px] transition-all",
                current === slug
                  ? "border-[#111111] bg-[#111111] font-medium text-white"
                  : "border-[rgba(0,0,0,.08)] text-[#777777] hover:bg-[rgba(255,255,255,.7)] hover:text-[var(--foreground)]",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      </section>

      <div className="mt-6">{children}</div>
    </div>
  );
}


function EventProcessBar({
  event,
  current,
}: {
  event: EventItem;
  current: string;
}) {
  const stages = [
    { slug: "", label: "Overview", done: true },
    {
      slug: "landing",
      label: "Landing",
      done: event.sections.some((s) => s.visible),
    },
    { slug: "form", label: "Form", done: event.fields.length >= 3 },
    { slug: "tickets", label: "Tickets", done: event.tickets.length > 0 },
    {
      slug: "participants",
      label: "Live",
      done: event.status === "PUBLISHED",
    },
  ];
  const currentIndex = Math.max(
    0,
    stages.findIndex((s) => s.slug === current),
  );
  const firstIncomplete = stages.findIndex((s) => !s.done);
  const activeIndex =
    current !== "" || currentIndex > 0
      ? currentIndex
      : firstIncomplete === -1
        ? stages.length - 1
        : firstIncomplete;
  const progress =
    stages.length <= 1 ? 100 : (activeIndex / (stages.length - 1)) * 100;
  return (
    <div className="mx-5 mt-2 flex items-center gap-2 rounded-full bg-[rgba(0,0,0,.04)] p-1 sm:mx-7">
      <div className="ds-process-pill flex min-w-[170px] flex-col px-5 py-2">
        <strong className="text-[12px] font-medium">Event Journey</strong>
        <small className="text-[9px] opacity-80">
          {stages[activeIndex]?.label} stage
        </small>
      </div>
      <div className="relative flex flex-1 items-center overflow-hidden rounded-full px-1 py-1.5">
        <div
          className="absolute inset-y-1.5 left-3 right-3 rounded-full transition-[background] duration-500"
          style={{
            background: `linear-gradient(90deg,#8cbab5 0%,#cfe2df ${progress}%,rgba(255,255,255,.6) ${progress}%)`,
          }}
        />
        {stages.map((stage, i) => (
          <Link
            key={stage.label}
            href={`/events/${event.id}${stage.slug ? `/${stage.slug}` : ""}`}
            className={cn(
              "relative z-10 flex flex-1 items-center gap-2 py-0.5 pl-2.5 text-left text-[10.5px] transition-colors sm:pl-4",
              i === activeIndex
                ? "font-medium text-white"
                : "text-[#666666] hover:text-[#1b1b1b]",
            )}
          >
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full border bg-white text-[10px] font-medium",
                (stage.done || i === activeIndex) &&
                  "border-[var(--teal)] bg-[var(--teal)] text-white",
                stage.done &&
                  i !== activeIndex &&
                  "border-[var(--teal-dark)] bg-[var(--teal-dark)]",
              )}
            >
              {stage.done ? "✓" : i + 1}
            </span>
            <span className="hidden md:inline">{stage.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
