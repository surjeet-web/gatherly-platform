"use client";
import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Archive,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Filter,
  Mail,
  MoreHorizontal,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  Share2,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { usePlatform } from "@/lib/store";
import type { EventItem, Registration } from "@/lib/types";
import { downloadFile, formatDate, toCsv } from "@/lib/utils";
import { Avatar, Progress } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

function readiness(event: EventItem, regs: Registration[]) {
  const parts = [
    event.sections.length >= 3 ? 100 : event.sections.length * 30,
    Math.min(100, event.fields.length * 17),
    event.tickets.length ? 100 : 0,
    event.status === "PUBLISHED" ? 100 : Math.min(100, regs.length * 10 + 20),
  ];
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}
function grade(score: number) {
  if (score >= 80) return "Grade A";
  if (score >= 60) return "Grade B";
  if (score >= 40) return "Grade C";
  return "Grade D";
}
function badgeTone(score: number) {
  if (score >= 75) return "hi";
  if (score >= 55) return "good";
  if (score >= 35) return "mid";
  return "low";
}

function Gauge({ value }: { value: number }) {
  const ticks = useMemo(
    () =>
      Array.from({ length: 25 }, (_, i) => {
        const angle = Math.PI - (i / 24) * Math.PI;
        const round = (n: number) => Math.round(n * 100) / 100;
        const x1 = round(110 + Math.cos(angle) * 86);
        const y1 = round(104 - Math.sin(angle) * 86);
        const x2 = round(110 + Math.cos(angle) * 98);
        const y2 = round(104 - Math.sin(angle) * 98);
        return { x1, y1, x2, y2, on: (i / 24) * 100 <= value };
      }),
    [value],
  );
  return (
    <div className="relative mx-auto w-full max-w-[240px]">
      <svg viewBox="0 0 220 118" className="w-full">
        {ticks.map((tick, i) => (
          <line
            key={i}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            stroke={tick.on ? "#5e9c97" : "#d8d8d3"}
            strokeWidth={i % 6 === 0 ? 3 : 1.6}
          />
        ))}
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 pt-2">
        <span className="text-[44px] font-light leading-none tracking-[-1px]">
          {value}
        </span>
        <span className="flex flex-col items-start gap-1">
          <span className="text-[11px]">{grade(value)}</span>
          <span className="rounded-full bg-[var(--lime)] px-2 py-0.5 text-[9.5px]">
            → Steady
          </span>
        </span>
      </div>
    </div>
  );
}

function FieldRow({
  label,
  children,
  icon,
}: {
  label: string;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="ds-field">
      <div className="min-w-0">
        <label className="ds-label">{label}</label>
        <p className="truncate text-[12px]">{children}</p>
      </div>
      {icon}
    </div>
  );
}

export function DashboardScreen() {
  const { state, deleteEvent, createEvent, updateEvent } = usePlatform();
  const toast = useToast();
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string>("");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState("summary");
  const [stageView, setStageView] = useState<number | null>(null);
  const [timelineQuery, setTimelineQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionOpen, setActionOpen] = useState(false);
  const [spinKey, setSpinKey] = useState(0);

  const sorted = useMemo(
    () =>
      [...state.events].sort(
        (a, b) => +new Date(a.date) - +new Date(b.date),
      ),
    [state.events],
  );
  const upcoming = sorted.filter(
    (e) => +new Date(e.date) >= Date.now() - 86400000,
  );
  const past = sorted.filter((e) => +new Date(e.date) < Date.now() - 86400000);
  const filteredUpcoming = upcoming.filter((e) =>
    e.name.toLowerCase().includes(query.toLowerCase()),
  );

  const selected =
    sorted.find((e) => e.id === selectedId) ||
    upcoming.find((e) => e.status === "PUBLISHED") ||
    sorted[0];
  const regs = selected
    ? state.registrations.filter((r) => r.eventId === selected.id)
    : [];
  const filteredTimeline = timelineQuery
    ? regs.filter((r) => `${r.name} ${r.email}`.toLowerCase().includes(timelineQuery.toLowerCase()))
    : regs;
  const score = selected ? readiness(selected, regs) : 0;
  const filled = selected
    ? Math.round((regs.length / Math.max(1, selected.capacity)) * 100)
    : 0;
  const attentionCount = sorted.filter(
    (e) => e.status !== "PUBLISHED" || readiness(e, state.registrations.filter((r) => r.eventId === e.id)) < 80,
  ).length;
  const recentRegs = state.registrations.filter(
    (r) => +new Date(r.createdAt) >= Date.now() - 7 * 86400000,
  ).length;

  const stages = useMemo(() => {
    if (!selected) return [];
    return [
      { label: "Created", done: true },
      {
        label: "Landing",
        done: selected.sections.some((s) => s.visible),
      },
      { label: "Form", done: selected.fields.length >= 3 },
      { label: "Tickets", done: selected.tickets.length > 0 },
      { label: "Live", done: selected.status === "PUBLISHED" },
    ];
  }, [selected]);
  const currentStage = stages.findIndex((s) => !s.done);
  const effectiveStage =
    stageView ??
    (currentStage === -1 ? stages.length - 1 : Math.max(0, currentStage));
  const stageProgress =
    stages.length <= 1
      ? 100
      : (effectiveStage / (stages.length - 1)) * 100;
  const daysActive = selected
    ? Math.max(
        0,
        Math.floor((Date.now() - +new Date(selected.createdAt)) / 86400000),
      )
    : 0;

  const insights = useMemo(() => {
    if (!selected) return [];
    const closes = selected.registrationEnd
      ? formatDate(selected.registrationEnd, { month: "long", day: "numeric" })
      : "open now";
    return [
      {
        text: `Registration closes ${closes}`,
        bold: closes,
      },
      {
        text: `${regs.length} of ${selected.capacity} seats filled (${filled}%)`,
        bold: `${filled}%`,
      },
      {
        text: `Form has ${selected.fields.length} fields (${selected.fields.filter((f) => f.required).length} required)`,
        bold: `${selected.fields.length} fields`,
      },
      {
        text: `Starts ${formatDate(selected.date)} at ${selected.startTime}`,
        bold: formatDate(selected.date),
      },
    ];
  }, [selected, regs.length, filled]);

  const steps = useMemo(() => {
    if (!selected) return [];
    const list = [
      {
        title: "Finish landing page",
        small: `Step 1 · ${selected.sections.filter((s) => s.visible).length} of ${selected.sections.length} visible`,
        copy: "Make the first impression moments before they register.",
        href: `/events/${selected.id}/landing`,
        done: selected.sections.some((s) => s.visible),
      },
      {
        title: "Polish registration form",
        small: `Step 2 · ${selected.fields.length} fields`,
        copy: "Ask only what you need — every extra field costs sign-ups.",
        href: `/events/${selected.id}/form`,
        done: selected.fields.length >= 3,
      },
      {
        title: "Invite participants",
        small: `Step 3 · ${regs.length} registered`,
        copy: "Share the page link and watch capacity fill.",
        href: `/events/${selected.id}/participants`,
        done: regs.length > 20,
      },
    ];
    const activeIndex = list.findIndex((s) => !s.done);
    return list.map((step, i) => ({
      ...step,
      active: i === activeIndex,
      done: step.done,
    }));
  }, [selected, regs.length]);

  const loopRows = selected
    ? [
        { rank: 1, label: "Review new registrations", note: `${regs.length} registered · ${recentRegs} this week`, href: `/events/${selected.id}/participants` },
        { rank: 2, label: "Finish landing page", note: `${selected.sections.filter((s) => s.visible).length} of ${selected.sections.length} sections visible`, href: `/events/${selected.id}/landing` },
        { rank: 3, label: "Check capacity", note: `${filled}% filled · ${selected.capacity - regs.length} seats left`, href: `/events/${selected.id}/tickets` },
        { rank: 4, label: "Publish or share", note: selected.status === "PUBLISHED" ? "Live at /e/" + selected.slug : "Draft — not public yet", href: `/e/${selected.slug}` },
        { rank: 5, label: "Export participants", note: "CSV with every answer", href: `/events/${selected.id}/participants` },
      ]
    : [];

  function exportCsv() {
    if (!selected) return;
    downloadFile(
      "\uFEFF" +
        toCsv(
          regs.map((r) => ({
            ID: r.id,
            Name: r.name,
            Email: r.email,
            Phone: r.phone,
            Registered: r.createdAt,
          })),
        ),
      `${selected.slug}-participants.csv`,
    );
    toast("Participant CSV downloaded");
  }

  const workCard = (event: EventItem) => {
    const eventRegs = state.registrations.filter((r) => r.eventId === event.id);
    const eventScore = readiness(event, eventRegs);
    const active = selected?.id === event.id;
    return (
      <motion.button
        key={event.id}
        layout
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.99 }}
        onClick={() => {
          setSelectedId(event.id);
          setStageView(null);
          setTab("summary");
        }}
        className={cn(
          "mb-1 w-full rounded-2xl bg-[#fafaf8] p-3.5 text-left transition-shadow",
          active && "bg-[var(--lime-soft)] shadow-sm",
        )}
      >
        <div className="flex items-start gap-2.5">
          <Avatar name={event.name} className="size-[30px] text-[10px]" />
          <div className="min-w-0 flex-1">
            <strong className="block truncate text-[14px] font-medium">
              {event.name}
            </strong>
            <small className="text-[11px] text-[var(--muted)]">
              {formatDate(event.date)} · {event.venue.split(",")[0]}
            </small>
          </div>
          <span
            role="button"
            tabIndex={0}
            aria-label={`Open ${event.name}`}
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/events/${event.id}`);
            }}
            className="grid size-[30px] shrink-0 place-items-center rounded-full border border-[#d8d8d3] bg-white"
          >
            <ArrowRight className="size-3.5" />
          </span>
        </div>
        <div className="mt-3.5 flex items-center gap-1.5">
          <span className="ds-tag">{event.category}</span>
          <span className="ds-tag">
            {eventRegs.length} registered
          </span>
          <span
            className={cn(
              "ml-auto grid size-[26px] place-items-center rounded-full text-[10px] font-medium",
              badgeTone(eventScore) === "hi" && "bg-[#111111] text-white",
              badgeTone(eventScore) === "good" && "bg-[#d8efc3]",
              badgeTone(eventScore) === "mid" && "bg-[#f6dfb3]",
              badgeTone(eventScore) === "low" && "bg-[#f6cfc4]",
            )}
          >
            {eventScore}
          </span>
        </div>
      </motion.button>
    );
  };

  if (!selected) {
    return (
      <div className="ds-card mt-2 p-10 text-center">
        <CalendarDays className="mx-auto size-7" />
        <h1 className="mt-3 text-[20px] font-normal">No events yet</h1>
        <p className="mt-1 text-[12px] text-[var(--muted)]">
          Create your first gathering to see it here.
        </p>
        <button
          className="ds-btn-dark mt-4"
          onClick={() => router.push("/events/new")}
        >
          <Plus className="size-3.5" /> New event
        </button>
      </div>
    );
  }

  return (
    <div className="grid min-h-0 items-start gap-0 lg:grid-cols-[330px_minmax(0,1fr)]">
      {/* ── My Work ── */}
      <section className="flex min-h-0 flex-col lg:sticky lg:top-0">
        <div className="flex items-center justify-between px-4 pb-2.5 pt-5">
          <h2 className="text-[22px] font-normal tracking-[-.3px]">My Work</h2>
          <div className="flex gap-1.5">
            <button
              className="ds-icon-btn"
              title="Refresh"
              aria-label="Refresh"
              onClick={() => {
                setSpinKey((k) => k + 1);
                toast("Workspace refreshed");
              }}
            >
              <motion.span
                key={spinKey}
                animate={{ rotate: spinKey ? 360 : 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="grid place-items-center"
              >
                <RefreshCw className="size-3.5" />
              </motion.span>
            </button>
            <button
              className="ds-icon-btn"
              title="Calendar"
              aria-label="Calendar"
              onClick={() => router.push("/events")}
            >
              <CalendarDays className="size-3.5" />
            </button>
            <button
              className="ds-icon-btn"
              title="New event"
              aria-label="New event"
              onClick={() => router.push("/events/new")}
            >
              <Plus className="size-3.5" />
            </button>
          </div>
        </div>

        <label className="ds-search mx-3 mb-2">
          <Search className="size-3.5 shrink-0 text-[var(--muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search My Work"
            className="min-w-0 flex-1 bg-transparent text-[11.5px] outline-none"
          />
          <Filter className="size-3.5 shrink-0 text-[var(--muted)]" />
        </label>

        <div className="px-4 pb-1 pt-1">
          <p className="text-[12px] leading-snug text-[#444444]">
            <b className="font-medium text-[#1b1b1b]">
              {attentionCount} event{attentionCount === 1 ? "" : "s"} need attention
            </b>{" "}
            · {recentRegs} new registration{recentRegs === 1 ? "" : "s"} this week
          </p>
          <div className="mt-2 flex gap-1.5">
            <button className="ds-btn-dark !px-3.5 !py-1.5" onClick={() => router.push("/events/new")}>
              <Plus className="size-3.5" /> Create event
            </button>
            <button className="ds-btn-light !px-3.5 !py-1.5" onClick={() => router.push(`/events/${selected.id}/participants`)}>
              Review registrations
            </button>
          </div>
        </div>

        <div className="scroll-thin max-h-[calc(100vh-300px)] overflow-y-auto px-2 pb-4">
          {filteredUpcoming.length > 0 && (
            <>
              <p className="my-2.5 text-center text-[11px] text-[var(--muted)]">
                Upcoming
              </p>
              {filteredUpcoming.map(workCard)}
            </>
          )}
          {past.length > 0 && (
            <>
              <p className="my-2.5 text-center text-[11px] text-[var(--muted)]">
                Earlier
              </p>
              {past.map(workCard)}
            </>
          )}
          {!filteredUpcoming.length && !past.length && (
            <p className="px-4 py-10 text-center text-[11.5px] text-[var(--muted)]">
              Nothing matches “{query}”.
            </p>
          )}

          <p className="mb-1 mt-4 px-2 text-center text-[11px] text-[var(--muted)]">
            Daily loop
          </p>
          {loopRows.map((row) => (
            <button
              key={row.label}
              onClick={() => router.push(row.href)}
              className="mb-1 flex w-full items-center gap-2.5 rounded-2xl bg-[#fafaf8] px-3 py-2.5 text-left transition hover:bg-[var(--lime-soft)]"
            >
              <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-[#111111] font-mono text-[9px] text-white">
                {row.rank}
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[12px] font-medium">{row.label}</b>
                <span className="block truncate text-[10px] text-[var(--muted)]">{row.note}</span>
              </span>
              <ChevronRight className="size-3.5 shrink-0 text-[var(--muted)]" />
            </button>
          ))}
          <div className="mt-3 flex flex-wrap gap-1.5 px-2">
            {[
              ["Events", "/events"],
              ["Participants", "/participants"],
              ["Insights", "/analytics"],
              ["Playbook", "/playbook"],
              ["Atlas", "/design-atlas"],
            ].map(([label, href]) => (
              <button key={href} onClick={() => router.push(href)} className="ds-chip hover:bg-white">
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Record ── */}
      <main className="record-bg scroll-thin min-w-0 overflow-y-auto rounded-[18px] px-3.5 pb-5 sm:px-4 lg:max-h-[calc(100vh-150px)]">
        <div className="ds-toolbar -mx-3.5 flex flex-wrap items-center gap-1 px-4 py-2.5 sm:-mx-4">
          <button
            className="ds-tool"
            onClick={() => router.push("/events/new")}
          >
            <Plus className="size-3.5" /> New
          </button>
          <button className="ds-tool" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="size-3.5" /> Delete
          </button>
          <button
            className="ds-tool"
            onClick={() => { setSpinKey((k) => k + 1); window.location.reload(); }}
          >
            <RefreshCw className="size-3.5" /> Refresh
          </button>
          <button className="ds-tool" onClick={exportCsv}>
            <Download className="size-3.5" /> Export
          </button>
          <button
            className="ds-tool"
            onClick={() => toast(`Readiness ${score}% · ${grade(score)}`)}
          >
            <Sparkles className="size-3.5" /> Quality
          </button>
          <button
            className="ds-tool"
            onClick={() => router.push(`/events/${selected.id}/landing`)}
          >
            <Share2 className="size-3.5" /> Build
          </button>
          <span className="ml-auto" />
          <button
            className="ds-icon-btn"
            aria-label="More actions"
            onClick={() => setActionOpen(true)}
          >
            <MoreHorizontal className="size-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 px-1.5 pb-4 pt-4">
          <Avatar
            name={selected.name}
            className="size-[66px] border-[3px] border-white text-[18px]"
          />
          <div>
            <h1 className="text-[24px] font-normal tracking-[-.4px]">
              {selected.name}
            </h1>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="ds-chip">Event</span>
              <span className="ds-chip">{selected.category}</span>
              <span className="ds-chip">
                {selected.status === "PUBLISHED" ? "Live" : selected.status}
              </span>
            </div>
          </div>
          <dl className="ml-auto flex flex-wrap items-center gap-x-8 gap-y-3">
            <div>
              <dt className="mb-1 text-[9.5px] text-[var(--muted)]">Source</dt>
              <dd className="text-[12px]">{selected.organizerName}</dd>
            </div>
            <div>
              <dt className="mb-1 text-[9.5px] text-[var(--muted)]">Filled</dt>
              <dd className="text-[12px]">{filled}%</dd>
            </div>
            <div>
              <dt className="mb-1 text-[9.5px] text-[var(--muted)]">Status</dt>
              <dd className="text-[12px]">
                {selected.status === "PUBLISHED" ? "New registrations open" : selected.status}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <Avatar name={state.user.name} className="size-[30px] text-[10px]" />
              <div>
                <dt className="mb-1 text-[9.5px] text-[var(--muted)]">Owner</dt>
                <dd className="text-[12px]">{state.user.name}</dd>
              </div>
            </div>
          </dl>
        </div>

        {/* Process */}
        <div className="flex items-center gap-2 rounded-full bg-[rgba(255,255,255,.5)] p-1">
          <div className="ds-process-pill flex min-w-[190px] flex-col px-5 py-2 sm:min-w-[230px]">
            <strong className="text-[12px] font-medium">Event Journey</strong>
            <small className="text-[9px] opacity-80">
              Active for {daysActive} day{daysActive === 1 ? "" : "s"}
            </small>
          </div>
          <button
            className="grid size-[22px] shrink-0 place-items-center rounded-full bg-[rgba(255,255,255,.85)]"
            aria-label="Previous stage"
            onClick={() =>
              setStageView(Math.max(0, effectiveStage - 1))
            }
          >
            <ChevronLeft className="size-3.5" />
          </button>
          <div className="relative flex flex-1 items-center overflow-hidden rounded-full px-1 py-1.5">
            <div
              className="absolute inset-y-1.5 left-3 right-3 rounded-full transition-[background] duration-500"
              style={{
                background: `linear-gradient(90deg,#8cbab5 0%,#cfe2df ${stageProgress}%,rgba(255,255,255,.6) ${stageProgress}%)`,
              }}
            />
            {stages.map((stage, i) => (
              <button
                key={stage.label}
                onClick={() => setStageView(i)}
                className={cn(
                  "relative z-10 flex flex-1 items-center gap-2 py-0.5 pl-2.5 text-left text-[10.5px] transition-colors sm:pl-4",
                  i === effectiveStage ? "font-medium text-white" : "text-[#666666]",
                )}
              >
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full border bg-white",
                    stage.done || i === effectiveStage
                      ? "border-[var(--teal)] bg-[var(--teal)] text-white"
                      : "border-[#e3e3df]",
                    stage.done && i !== effectiveStage && "bg-[var(--teal-dark)] border-[var(--teal-dark)]",
                  )}
                >
                  {stage.done ? (
                    <Check className="size-3" />
                  ) : (
                    <span className="text-[10px] font-medium">{i + 1}</span>
                  )}
                </span>
                <span className="hidden md:inline">{stage.label}</span>
              </button>
            ))}
          </div>
          <button
            className="grid size-[22px] shrink-0 place-items-center rounded-full bg-[rgba(255,255,255,.85)]"
            aria-label="Next stage"
            onClick={() =>
              setStageView(Math.min(stages.length - 1, effectiveStage + 1))
            }
          >
            <ChevronRight className="size-3.5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-2.5 mt-4 flex flex-wrap gap-1.5">
          {[
            ["summary", "Summary"],
            ["analytics", "Relationship Analytics"],
            ["details", "Details"],
            ["related", "Related"],
          ].map(([value, label]) => (
            <motion.button
              key={value}
              whileTap={{ scale: 0.96 }}
              onClick={() => setTab(value)}
              className={cn(
                "rounded-full border px-4 py-2 text-[11.5px] transition-colors",
                tab === value
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[rgba(0,0,0,.06)] text-[#777777] hover:bg-[rgba(255,255,255,.65)]",
              )}
            >
              {label}
            </motion.button>
          ))}
          <Link
            href={`/events/${selected.id}`}
            className="ml-auto hidden items-center gap-1 self-center rounded-full bg-[var(--lime)] px-3.5 py-2 text-[11px] font-medium text-[#1b1b1b] transition hover:brightness-105 sm:inline-flex"
          >
            Open workspace <ArrowRight className="size-3" />
          </Link>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab + selected.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            {tab === "summary" && (
              <div className="grid gap-2 xl:grid-cols-3">
                <section className="ds-card">
                  <h3 className="mb-2 text-[16px] font-normal">Organizer</h3>
                  <FieldRow label="Event">{selected.name}</FieldRow>
                  <FieldRow label="Organizer">{selected.organizerName}</FieldRow>
                  <FieldRow label="Venue">{selected.venue}</FieldRow>
                  <FieldRow
                    label="Contact email"
                    icon={<Mail className="size-3.5 text-[#888888]" />}
                  >
                    {selected.contactEmail}
                  </FieldRow>
                  <FieldRow
                    label="Date & time"
                    icon={<CalendarDays className="size-3.5 text-[#888888]" />}
                  >
                    {formatDate(selected.date)} · {selected.startTime}–
                    {selected.endTime}
                  </FieldRow>
                  <FieldRow
                    label="Capacity"
                    icon={<Users className="size-3.5 text-[#888888]" />}
                  >
                    {regs.length} of {selected.capacity} registered
                  </FieldRow>
                </section>

                <section className="ds-card">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-[16px] font-normal">Up Next</h3>
                    <button
                      className="ds-icon-btn"
                      aria-label="Reset steps"
                      onClick={() => setStageView(null)}
                    >
                      <RefreshCw className="size-3.5" />
                    </button>
                  </div>
                  <div className="mb-2.5 rounded-full border border-[#deded9] bg-[rgba(255,255,255,.5)] py-2 text-center text-[11px]">
                    Sequence: {selected.status} path
                  </div>
                  {steps.map((step) => (
                    <div
                      key={step.title}
                      className={cn(
                        "mb-1.5 rounded-[14px] bg-white p-3 transition-opacity",
                        step.active && "bg-[var(--lime)]",
                        step.done && !step.active && "opacity-60",
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="grid size-7 shrink-0 place-items-center rounded-full border border-[rgba(0,0,0,.08)] bg-white">
                          {step.done ? (
                            <Check className="size-3.5 text-[var(--teal-dark)]" />
                          ) : (
                            <ArrowRight className="size-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <strong
                            className={cn(
                              "block truncate text-[12px] font-medium",
                              step.done && "line-through decoration-1",
                            )}
                          >
                            {step.title}
                          </strong>
                          <small className="text-[9.5px] text-[#777777]">
                            {step.small}
                          </small>
                        </div>
                      </div>
                      <p className="mb-2.5 mt-2 border-t border-[rgba(0,0,0,.06)] pt-2 text-[11.5px]">
                        {step.copy}
                      </p>
                      {step.active && (
                        <div className="flex gap-1.5">
                          <Link href={step.href} className="ds-btn-dark">
                            Continue <ArrowRight className="size-3.5" />
                          </Link>
                        </div>
                      )}
                    </div>
                  ))}
                </section>

                <section className="ds-card">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-[16px] font-normal">Readiness Score</h3>
                    <button
                      className="ds-icon-btn"
                      aria-label="Open analytics"
                      onClick={() => router.push("/analytics")}
                    >
                      <ArrowRight className="size-3.5" />
                    </button>
                  </div>
                  <Gauge value={score} />
                  <ul className="mt-1">
                    {insights.map((insight) => (
                      <li
                        key={insight.text}
                        className="flex gap-2.5 border-b border-[#e2e2de] py-[7px] text-[11.5px] leading-snug last:border-0"
                      >
                        <span
                          className="mt-1 h-0 w-0 shrink-0 border-x-[6px] border-b-[10px] border-x-transparent"
                          style={{ borderBottomColor: "#5e9c97" }}
                        />
                        <span>
                          {insight.text.split(insight.bold)[0]}
                          <b className="font-semibold">{insight.bold}</b>
                          {insight.text.split(insight.bold)[1]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="ds-card">
                  <h3 className="mb-2 text-[16px] font-normal">Organization</h3>
                  <FieldRow label="Organization">
                    {state.organization.name}
                  </FieldRow>
                  <FieldRow label="Description">
                    {state.organization.description}
                  </FieldRow>
                  <FieldRow label="Contact">
                    {state.organization.email}
                  </FieldRow>
                </section>

                <section className="ds-card">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-[16px] font-normal">Timeline</h3>
                    <button
                      className="ds-icon-btn"
                      aria-label="Export timeline"
                      onClick={exportCsv}
                    >
                      <Download className="size-3.5" />
                    </button>
                  </div>
                  <label className="ds-search mb-2.5">
                    <Search className="size-3.5 text-[#888888]" />
                    <input
                      placeholder="Search Timeline"
                      value={timelineQuery}
                      onChange={(e) => setTimelineQuery(e.target.value)}
                      className="min-w-0 flex-1 bg-transparent text-[11.5px] outline-none"
                    />
                  </label>
                  <div className="space-y-1.5">
                    {filteredTimeline.slice(0, 4).map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl bg-white px-3 py-2.5 text-[11.5px] text-[#555555]"
                      >
                        <b className="font-medium text-[#222222]">{r.name}</b>{" "}
                        registered · {formatDate(r.createdAt)}
                      </div>
                    ))}
                    {!regs.length && (
                      <div className="rounded-xl bg-white px-3 py-2.5 text-[11.5px] text-[#555555]">
                        Event created — awaiting first registration
                      </div>
                    )}
                  </div>
                </section>

                <section className="ds-card">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-[16px] font-normal">Who’s attending</h3>
                    <Users className="size-4 text-[var(--muted)]" />
                  </div>
                  {regs.slice(0, 4).map((r, i) => (
                    <div
                      key={r.id}
                      className="mb-1.5 flex items-center gap-2.5 rounded-[14px] bg-white p-2.5"
                    >
                      <Avatar name={r.name} className="size-[30px] text-[10px]" />
                      <div className="min-w-0 flex-1">
                        <strong className="block truncate text-[12px] font-medium">
                          {r.name}
                        </strong>
                        <small className="truncate text-[9.5px] text-[var(--muted)]">
                          {r.email || selected.name}
                        </small>
                      </div>
                      <span className="flex gap-[2px]">
                        {[0, 1, 2, 3].map((bar) => (
                          <i
                            key={bar}
                            className={cn(
                              "block h-2.5 w-1 rounded-sm",
                              bar < 4 - (i % 3) ? "bg-[var(--teal)]" : "bg-[#dddddd]",
                            )}
                          />
                        ))}
                      </span>
                    </div>
                  ))}
                  {!regs.length && (
                    <p className="text-[11.5px] text-[var(--muted)]">
                      {selected.organizerName} is hosting this one.
                    </p>
                  )}
                </section>
              </div>
            )}

            {tab === "analytics" && (
              <div className="grid gap-2 xl:grid-cols-2">
                <section className="ds-card">
                  <h3 className="mb-1 text-[16px] font-normal">
                    Registration momentum
                  </h3>
                  <p className="mb-4 text-[11px] text-[var(--muted)]">
                    Last 7 days for {selected.name} · {regs.length} total
                  </p>
                  <div className="flex h-36 items-end gap-2">
                    {Array.from({ length: 7 }, (_, i) => {
                      const day = new Date(Date.now() - (6 - i) * 86400000);
                      const key = day.toISOString().slice(0, 10);
                      const v = regs.filter((r) => r.createdAt.startsWith(key)).length;
                      const weekMax = Math.max(1, ...Array.from({ length: 7 }, (_, d) => regs.filter((r) => r.createdAt.startsWith(new Date(Date.now() - (6 - d) * 86400000).toISOString().slice(0, 10))).length));
                      const pct = Math.max(4, Math.round((v / weekMax) * 100));
                      return (
                        <div key={key} className="flex flex-1 flex-col items-center justify-end gap-1.5">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${pct}%` }}
                            transition={{ duration: 0.5, delay: i * 0.05 }}
                            className={cn("w-full rounded-t-md", v > 0 ? "bg-[var(--teal-dark)]" : "bg-[#cfe2df]")}
                          />
                          <span className="text-[9px] text-[var(--muted)]">
                            {day.toLocaleDateString("en-US", { weekday: "narrow" })}
                          </span>
                          <span className="text-[9px] font-semibold text-[var(--muted)]">{v}</span>
                        </div>
                      );
                    })}
                  </div>
                </section>
                <section className="ds-card">
                  <h3 className="mb-3 text-[16px] font-normal">
                    Registrations by ticket
                  </h3>
                  {selected.tickets.map((ticket) => {
                    const count = regs.filter((r) => r.ticketId === ticket.id).length;
                    return (
                      <div key={ticket.id} className="mb-4 last:mb-0">
                        <div className="mb-1.5 flex justify-between text-[11.5px]">
                          <span>{ticket.name}</span>
                          <b className="font-mono text-[10px]">{count} / {ticket.capacity}</b>
                        </div>
                        <Progress value={count} max={Math.max(1, ticket.capacity)} />
                      </div>
                    );
                  })}
                  {!selected.tickets.length && (
                    <p className="text-[11.5px] text-[var(--muted)]">No ticket categories yet.</p>
                  )}
                </section>
              </div>
            )}

            {tab === "details" && (
              <section className="ds-card">
                <h3 className="mb-2 text-[16px] font-normal">Details</h3>
                <FieldRow label="Event name">{selected.name}</FieldRow>
                <FieldRow label="Description">{selected.description}</FieldRow>
                <FieldRow label="Category">{selected.category}</FieldRow>
                <FieldRow label="Mode">
                  {selected.mode === "OFFLINE" ? "In person" : "Online"}
                </FieldRow>
                <FieldRow label="Venue">{selected.venue}</FieldRow>
                <FieldRow label="Date">
                  {formatDate(selected.date)} · {selected.startTime}–
                  {selected.endTime}
                </FieldRow>
                <FieldRow label="Registration window">
                  {formatDate(selected.registrationStart)} →{" "}
                  {formatDate(selected.registrationEnd)}
                </FieldRow>
                <FieldRow label="Public URL">/e/{selected.slug}</FieldRow>
                <FieldRow label="Contact">{selected.contactEmail}</FieldRow>
                <div className="flex gap-2 pt-3">
                  <Link
                    href={`/events/${selected.id}/settings`}
                    className="ds-btn-dark"
                  >
                    Edit details
                  </Link>
                  <Link
                    href={`/e/${selected.slug}`}
                    target="_blank"
                    className="ds-btn-light"
                  >
                    Open public page
                  </Link>
                </div>
              </section>
            )}

            {tab === "related" && (
              <section className="ds-card">
                <h3 className="mb-3 text-[16px] font-normal">Related</h3>
                <div className="grid gap-2 sm:grid-cols-3">
                  {selected.tickets.map((ticket, i) => (
                    <div
                      key={ticket.id}
                      className="rounded-2xl bg-white p-3.5"
                      style={{
                        borderTop: `3px solid ${["#5e9c97", "#e2a83c", "#b09be8"][i % 3]}`,
                      }}
                    >
                      <b className="block text-[13px] font-medium">
                        {ticket.name}
                      </b>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[var(--muted)]">
                        {ticket.description}
                      </p>
                      <p className="mt-2 font-mono text-[10px] text-[var(--muted)]">
                        {regs.filter((r) => r.ticketId === ticket.id).length} /{" "}
                        {ticket.capacity} seats
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={`/events/${selected.id}/tickets`}
                    className="ds-btn-dark"
                  >
                    Manage tickets
                  </Link>
                  <Link
                    href={`/events/${selected.id}/participants`}
                    className="ds-btn-light"
                  >
                    View participants
                  </Link>
                  <span className="inline-flex items-center gap-1.5 px-2 text-[11px] text-[var(--muted)]">
                    <Phone className="size-3.5" /> {state.organization.phone}
                  </span>
                </div>
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomSheet
        open={actionOpen}
        onClose={() => setActionOpen(false)}
        title="Event actions"
        description={selected.name}
        footer={
          <button className="ds-btn-dark" onClick={() => setActionOpen(false)}>
            Done
          </button>
        }
      >
        <div className="space-y-1.5">
          <button className="ds-btn-light w-full !justify-start py-3" onClick={() => { setActionOpen(false); router.push(`/events/${selected.id}`); }}>
            Open workspace <ArrowRight className="ml-auto size-4" />
          </button>
          <button className="ds-btn-light w-full !justify-start py-3" onClick={async () => {
            try { await navigator.clipboard.writeText(`${window.location.origin}/e/${selected.slug}`); toast("Event link copied"); } catch { toast("Copy the link from the address bar", "error"); }
            setActionOpen(false);
          }}>
            Share event <Share2 className="ml-auto size-4" />
          </button>
          <button className="ds-btn-light w-full !justify-start py-3" onClick={async () => {
            const { id: _id, organizationId: _org, createdAt: _created, ...rest } = selected;
            void _id; void _org; void _created;
            const copy = await createEvent({ ...rest, name: `${selected.name} copy`, status: "DRAFT", registrationOpen: false });
            setSelectedId(copy.id);
            setActionOpen(false);
            toast("Event duplicated as draft");
          }}>
            Duplicate event <Copy className="ml-auto size-4" />
          </button>
          <button className="ds-btn-light w-full !justify-start py-3" onClick={() => {
            updateEvent(selected.id, { status: "CANCELLED", registrationOpen: false });
            setActionOpen(false);
            toast("Event archived");
          }}>
            Archive event <Archive className="ml-auto size-4" />
          </button>
          <button className="flex w-full items-center gap-2 rounded-full bg-[#f6cfc4] px-4 py-3 text-[11.5px] font-medium text-[#8f2f1d]" onClick={() => { setActionOpen(false); setConfirmDelete(true); }}>
            Delete event <Trash2 className="ml-auto size-4" />
          </button>
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (selected) {
            deleteEvent(selected.id);
            setSelectedId("");
            toast("Event deleted");
          }
        }}
        title="Delete this event?"
        description={`${selected.name} and its registrations will be removed permanently.`}
        confirmLabel="Delete permanently"
        destructive
      />
    </div>
  );
}
