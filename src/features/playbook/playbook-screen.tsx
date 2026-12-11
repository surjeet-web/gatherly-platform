"use client";
import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Component,
  Layers,
  LayoutGrid,
  Sparkles,
  Workflow,
  Zap,
} from "lucide-react";
import { PageHeader } from "@/components/ui/navigation";
import { Badge } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { usePlatform } from "@/lib/store";

const SCREENS: { id: string; name: string; route: string; cls: string }[] = [
  ["S01", "Welcome", "/", "ROOT"],
  ["S02", "Sign in", "/login", "ROOT"],
  ["S03", "Create organization", "/signup", "ROOT"],
  ["S04", "Recover access", "/forgot-password", "ROOT"],
  ["S05", "Organizer home", "/dashboard", "ROOT"],
  ["S06", "Events", "/events", "ROOT"],
  ["S07", "Create event", "/events/new", "DESTINATION"],
  ["S08", "Event overview", "/events/evt_future", "CHILD"],
  ["S09", "Landing page builder", "/events/evt_future/landing", "CHILD"],
  ["S10", "Registration form builder", "/events/evt_future/form", "CHILD"],
  ["S11", "Tickets & capacity", "/events/evt_future/tickets", "CHILD"],
  ["S12", "Event participants", "/events/evt_future/participants", "CHILD"],
  ["S13", "Event settings", "/events/evt_future/settings", "CHILD"],
  ["S14", "Public event page", "/e/futureforward-2027", "ROOT"],
  ["S15", "Registration confirmation", "/confirmation/REG-FF27-1042", "ROOT"],
  ["S16", "All participants", "/participants", "ROOT"],
  ["S17", "Insights", "/analytics", "ROOT"],
  ["S18", "Organization settings", "/settings", "ROOT"],
  ["S19", "Help & safety", "/help", "ROOT"],
  ["S20", "Admin organizations", "/admin", "ROOT"],
  ["S21", "Admin events", "/admin", "ROOT"],
  ["S22", "Admin reports", "/admin", "ROOT"],
  ["S23", "Design atlas", "/design-atlas", "ROOT"],
  ["S24", "Ticket & check-in", "/checkin/REG-FF27-1042", "ROOT"],
  ["S25", "Not found", "/missing", "ROOT"],
  ["S26", "System & access state", "/missing", "ROOT"],
].map(([id, name, route, cls]) => ({ id, name, route, cls }));

const SHEETS: [string, string, string][] = [
  ["SH01", "Notifications", "Drawer"],
  ["SH02", "Global search", "⌘K modal"],
  ["SH03", "Add page section", "Builder modal"],
  ["SH04", "Theme customizer", "Landing inspector"],
  ["SH05", "Field editor", "Form canvas panel"],
  ["SH06", "Ticket editor", "Modal"],
  ["SH07", "Participant detail", "Record sheet"],
  ["SH08", "Destructive confirmation", "Confirm dialog"],
  ["SH09", "Public registration", "Registration dialog"],
  ["SH10", "Share event", "BottomSheet"],
  ["SH11", "Report event", "BottomSheet"],
  ["SH12", "Contact organizer", "Mailto + help sheet"],
  ["SH13", "Media picker", "Builder upload zone"],
  ["SH14", "Action menu", "Toolbar tools"],
];

const INLINE: [string, string][] = [
  ["IN01", "Publish & registration toggles"],
  ["IN02", "Section visibility & ordering"],
  ["IN03", "Required-field toggle"],
  ["IN04", "Event filters"],
  ["IN05", "Participant filters"],
  ["IN06", "Mark notification read"],
  ["IN07", "Quick create"],
  ["IN08", "Toast & banner feedback"],
  ["IN09", "Transition layer"],
  ["IN10", "Coachmark & empty guidance"],
];

const JOBS: [number, string, string, string][] = [
  [1, "Read event health & new registrations", "5.0", "Daily loop"],
  [2, "Review a participant & their answers", "2.5", "Daily loop"],
  [4, "Publish or share the event", "2.5", "Daily loop"],
  [6, "Export participant data", "2.0", "Daily loop"],
  [3, "Refine the public event story", "1.7", "Daily loop"],
  [5, "Adjust form questions or tickets", "1.3", "Daily loop"],
  [7, "Maintain organization settings", "1.0", "Weekly"],
];

const FLOWS: [string, string, string][] = [
  ["FL-01", "Create and publish an event", "7 taps · 90s loop vs 11 taps naive"],
  ["FL-02", "Build the landing page", "Sections, reorder, live preview"],
  ["FL-03", "Configure registration & tickets", "Fields + categories + capacity"],
  ["FL-04", "Participant registers", "Form → validation → The Seal"],
  ["FL-05", "Review and export participants", "Filters, detail sheet, CSV"],
];

const COMPONENTS: [string, string, string][] = [
  ["BottomSheet", "T3", "SH01–SH14"],
  ["PersistentNav", "T3", "S05–S18"],
  ["NavDestination", "T2", "Sidebar"],
  ["LoopRow", "T2", "S05 home"],
  ["InlineLogRow", "T2", "S05 home"],
  ["SearchBar", "T2", "SH02, S06, S16"],
  ["FilterSheet", "T3", "S06, S12"],
  ["PickerSheet", "T3", "S07, S11, S18"],
  ["LibraryIndex", "T3", "SH02"],
  ["Stepper", "T2", "S07 wizard"],
  ["Timeline", "T2", "S14, S19"],
  ["TicketStub", "T2", "S15, S24"],
  ["Seal", "T2", "S15 signature"],
  ["AtlasGrid", "T3", "S23"],
  ["CompareView", "T3", "S23"],
  ["SystemStateTemplate", "T4", "S25, S26"],
  ["SheetHandle", "T2", "BottomSheet"],
  ["MotionPrimitive", "T3", "IN09 transitions"],
];

const MOTION: [string, string, string][] = [
  ["The Reveal", "Route entrance", "0–800ms · cubic-bezier(.22,1,.36,1)"],
  ["The Seal", "Registration confirmation", "1600ms · spring settle"],
  ["The Curtain", "Into the workspace", "760ms · cubic-bezier(.76,0,.24,1)"],
];

const FUTURE: [string, string, string][] = [
  ["NOW-01", "Production API adapter", "Deployment"],
  ["NOW-02", "Durable media storage", "S07, S09"],
  ["F-01", "AI event-copy assistant", "S09 · Next"],
  ["F-02", "Smart schedule builder", "S09 · Next"],
  ["F-03", "Native share sheet", "S14 · Next"],
  ["F-04", "Duplicate & archive events", "S06 · Next"],
  ["F-08", "Security center", "S18 · Next"],
  ["F-11", "Notification center", "S05 · Next"],
  ["F-05", "Public report form", "S14 · Later"],
  ["F-07", "Billing portal", "S18 · Later"],
];

function LoopRow({ rank, job, score, cadence }: (typeof JOBS)[number] extends never ? never : { rank: number; job: string; score: string; cadence: string }) {
  return (
    <div className="flex items-center gap-3 border-b border-[#e2e2de] py-2.5 last:border-0">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#111111] font-mono text-[10px] text-white">
        {rank}
      </span>
      <span className="min-w-0 flex-1 truncate text-[12.5px]">{job}</span>
      <span className="rounded-full bg-[#f6dfb3] px-2 py-0.5 font-mono text-[9px] text-[#7a5410]">
        {score}
      </span>
      <span className="hidden text-[10px] text-[var(--muted)] sm:block">
        {cadence}
      </span>
    </div>
  );
}

function SectionCard({
  icon,
  title,
  children,
  className,
}: {
  icon: ReactNode;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={cn("ds-card", className)}
    >
      <div className="mb-3 flex items-center gap-2.5">
        <span className="grid size-8 place-items-center rounded-full bg-[#111111] text-white">
          {icon}
        </span>
        <h3 className="text-[16px] font-normal">{title}</h3>
      </div>
      {children}
    </motion.section>
  );
}

export function PlaybookScreen() {
  const { state } = usePlatform();
  const firstId = state.events[0]?.id || "evt_future";
  const [filter, setFilter] = useState("ALL");
  const classes = ["ALL", "ROOT", "CHILD", "DESTINATION"];
  const screens = useMemo(
    () =>
      (filter === "ALL"
        ? SCREENS
        : SCREENS.filter((s) => s.cls === filter)
      ).map((s) => ({
        ...s,
        route: s.route.replaceAll("evt_future", firstId),
      })),
    [filter, firstId],
  );
  const done = COMPONENTS.length;

  return (
    <div className="record-bg -mx-3 rounded-[18px] px-4 pb-6 pt-5 sm:-mx-4 sm:px-5">
      <PageHeader
        eyebrow="Gatherly v16 · Complete plan"
        title="Feature playbook"
        description="26 screens, 14 sheets and 10 inline surfaces — every plan surface, fitted into this workspace design system and linked live."
        actions={
          <>
            <Badge tone="dark">Plan score 145/146</Badge>
            <Badge tone="green">
              <Check className="size-3" /> Plan-pass
            </Badge>
          </>
        }
      />

      <div className="mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Candidate surfaces", "128 → 50", "−61.9% consolidation"],
          ["Daily loop", "7 taps · 90s", "vs 11 taps naive"],
          ["Plan lint", "0 failures", "Sins 0/12 · gates pass"],
          ["Signature", "The Seal", "Reveal · Seal · Curtain"],
        ].map(([label, value, caption]) => (
          <div key={label} className="ds-card !p-4">
            <p className="text-[9.5px] uppercase tracking-[.14em] text-[var(--muted)]">
              {label}
            </p>
            <p className="mt-1.5 text-[20px] font-normal tracking-[-.02em]">
              {value}
            </p>
            <p className="text-[10.5px] text-[var(--muted)]">{caption}</p>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-2 xl:grid-cols-2">
        <SectionCard icon={<Zap className="size-4" />} title="Daily loop — top jobs">
          {JOBS.map(([rank, job, score, cadence]) => (
            <LoopRow
              key={rank}
              rank={rank}
              job={job}
              score={score}
              cadence={cadence}
            />
          ))}
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--muted)]">
            North star: weekly organizer loops completed. The loop lives on
            the Overview home — health, participants, readiness, capacity.
          </p>
        </SectionCard>

        <SectionCard icon={<Workflow className="size-4" />} title="Core flows">
          {FLOWS.map(([id, name, note]) => (
            <div
              key={id}
              className="flex items-center gap-3 border-b border-[#e2e2de] py-2.5 last:border-0"
            >
              <span className="rounded-full bg-[#cfe2df] px-2.5 py-1 font-mono text-[9px] text-[#235855]">
                {id}
              </span>
              <div className="min-w-0 flex-1">
                <b className="block truncate text-[12.5px] font-medium">
                  {name}
                </b>
                <span className="text-[10.5px] text-[var(--muted)]">{note}</span>
              </div>
              <ChevronRight className="size-3.5 shrink-0 text-[var(--muted)]" />
            </div>
          ))}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {MOTION.map(([name, trigger]) => (
              <span key={name} className="ds-chip">
                {name} · {trigger}
              </span>
            ))}
          </div>
        </SectionCard>

        <SectionCard
          icon={<LayoutGrid className="size-4" />}
          title="Screen index — S01–S26"
          className="xl:col-span-2"
        >
          <div className="mb-3 flex flex-wrap gap-1.5">
            {classes.map((cls) => (
              <button
                key={cls}
                onClick={() => setFilter(cls)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-[11px] transition",
                  filter === cls
                    ? "border-[#111111] bg-[#111111] text-white"
                    : "border-[rgba(0,0,0,.08)] text-[#777777] hover:bg-white/70",
                )}
              >
                {cls === "ALL" ? "All screens" : cls}
                <span className="ml-1.5 font-mono text-[9px] opacity-70">
                  {cls === "ALL"
                    ? SCREENS.length
                    : SCREENS.filter((s) => s.cls === cls).length}
                </span>
              </button>
            ))}
          </div>
          <AnimatePresence mode="popLayout">
            <motion.div layout className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {screens.map((screen) => (
                <motion.div key={screen.id} layout initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
                <Link
                  href={screen.route}
                  className="group flex items-center gap-2.5 rounded-2xl bg-white/70 px-3 py-2.5 transition hover:bg-[var(--lime-soft)]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#111111] font-mono text-[9px] text-white">
                    {screen.id}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[12px] font-medium">
                      {screen.name}
                    </b>
                    <span className="block truncate font-mono text-[9px] text-[var(--muted)]">
                      {screen.route}
                    </span>
                  </span>
                  <span className="ds-tag">{screen.cls}</span>
                  <ArrowRight className="size-3.5 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5" />
                </Link>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </SectionCard>

        <SectionCard icon={<Layers className="size-4" />} title="Sheets — SH01–SH14">
          <div className="grid gap-1.5 sm:grid-cols-2">
            {SHEETS.map(([id, name, impl]) => (
              <div
                key={id}
                className="flex items-center gap-2.5 rounded-2xl bg-white/70 px-3 py-2"
              >
                <span className="font-mono text-[9px] font-semibold text-[var(--teal-dark)]">
                  {id}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-[11.5px] font-medium">
                    {name}
                  </b>
                  <span className="text-[9.5px] text-[var(--muted)]">{impl}</span>
                </span>
                <Check className="size-3.5 shrink-0 text-[var(--teal)]" />
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {INLINE.map(([id, name]) => (
              <span key={id} className="ds-chip">
                <span className="font-mono text-[8.5px] text-[var(--teal-dark)]">
                  {id}
                </span>{" "}
                {name}
              </span>
            ))}
          </div>
        </SectionCard>

        <SectionCard icon={<Component className="size-4" />} title="Component system">
          <p className="mb-2 text-[11px] text-[var(--muted)]">
            50 registered contracts + {done} v16 parts. BottomSheet and
            PersistentNav ship in this shell.
          </p>
          <div className="scroll-thin max-h-[300px] overflow-y-auto pr-1">
            {COMPONENTS.map(([name, tier, used]) => (
              <div
                key={name}
                className="flex items-center gap-2.5 border-b border-[#e2e2de] py-2 last:border-0"
              >
                <b className="min-w-0 flex-1 truncate text-[12px] font-medium">
                  {name}
                </b>
                <span className="rounded-full bg-[#f0eeea] px-2 py-0.5 font-mono text-[9px]">
                  {tier}
                </span>
                <span className="hidden text-[10px] text-[var(--muted)] sm:block">
                  {used}
                </span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard icon={<Sparkles className="size-4" />} title="Motion signatures" className="xl:col-span-2">
          <div className="grid gap-2 sm:grid-cols-3">
            {MOTION.map(([name, trigger, timing]) => (
              <div key={name} className="rounded-2xl bg-white/70 p-4">
                <b className="text-[13px] font-medium">{name}</b>
                <p className="mt-1 text-[11px] text-[var(--muted)]">{trigger}</p>
                <p className="mt-2 font-mono text-[9px] text-[var(--teal-dark)]">
                  {timing}
                </p>
              </div>
            ))}
          </div>
          <h4 className="mb-2 mt-4 flex items-center gap-2 text-[13px] font-medium">
            <BookOpen className="size-4 text-[var(--teal-dark)]" /> Future slots
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {FUTURE.map(([id, name, horizon]) => (
              <span key={id} className="ds-chip">
                <span className="font-mono text-[8.5px] text-[var(--teal-dark)]">
                  {id}
                </span>{" "}
                {name} · {horizon}
              </span>
            ))}
          </div>
        </SectionCard>
      </div>

      <p className="mt-4 px-1 text-center text-[10.5px] text-[var(--muted)]">
        Source: Gatherly v16 Complete Plan · 26 screens + 14 sheets + 10 inline
        surfaces · Every card above opens the live screen in this app.
      </p>
    </div>
  );
}
