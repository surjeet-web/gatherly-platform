"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { BarChart3, CalendarDays, Download, Ticket, Users } from "lucide-react";
import { usePlatform } from "@/lib/store";
import { Button, Progress } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/navigation";
import { StatCard } from "@/components/ui/data-display";
import { downloadFile, toCsv } from "@/lib/utils";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

/** S17 — Insights (plan §10): real registration momentum + channels. */
export function AnalyticsScreen() {
  const { state } = usePlatform();
  const toast = useToast();
  const [range, setRange] = useState<7 | 14 | 30>(14);

  const capacity = state.events.reduce((sum, e) => sum + e.capacity, 0);
  const fill = capacity
    ? Math.round((state.registrations.length / capacity) * 100)
    : 0;

  const buckets = useMemo(() => {
    const days = Array.from({ length: range }, (_, i) => {
      const date = new Date(Date.now() - (range - 1 - i) * 86400000);
      const key = date.toISOString().slice(0, 10);
      const count = state.registrations.filter((r) =>
        r.createdAt.startsWith(key),
      ).length;
      return {
        key,
        label: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        count,
      };
    });
    return days;
  }, [range, state.registrations]);
  const maxBucket = Math.max(1, ...buckets.map((b) => b.count));
  const inRange = buckets.reduce((sum, b) => sum + b.count, 0);

  const perEvent = useMemo(
    () =>
      state.events
        .map((event) => {
          const regs = state.registrations.filter(
            (r) => r.eventId === event.id,
          );
          return {
            event,
            count: regs.length,
            percent: Math.round(
              (regs.length / Math.max(1, event.capacity)) * 100,
            ),
          };
        })
        .sort((a, b) => b.percent - a.percent),
    [state.events, state.registrations],
  );

  const tickets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of state.registrations)
      counts.set(r.ticketId, (counts.get(r.ticketId) || 0) + 1);
    return state.events
      .flatMap((e) => e.tickets.map((t) => ({ name: `${e.name} · ${t.name}`, count: counts.get(t.id) || 0, capacity: t.capacity })))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [state.events, state.registrations]);

  function exportReport() {
    downloadFile(
      "\uFEFF" +
        toCsv(
          buckets.map((b) => ({ Date: b.label, Registrations: b.count })),
        ),
      "gatherly-insights.csv",
    );
    toast("Insights report exported");
  }

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="See what’s resonating"
        description="Registration momentum, capacity and ticket mix — from your live database."
        actions={
          <>
            <div className="flex items-center gap-1 rounded-full bg-[#f0eeea] p-1 text-[11px]">
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setRange(d)}
                  className={cn(
                    "rounded-full px-3 py-1.5 transition",
                    range === d
                      ? "bg-[#111111] text-white"
                      : "text-[var(--muted)] hover:text-[#1b1b1b]",
                  )}
                >
                  {d}d
                </button>
              ))}
            </div>
            <Button
              variant="dark"
              icon={<Download className="size-4" />}
              onClick={exportReport}
            >
              Export report
            </Button>
          </>
        }
      />

      <div className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registrations"
          value={state.registrations.length}
          caption="Across every event"
          icon={<Users className="size-4" />}
          trend={inRange ? `${inRange} in last ${range} days` : undefined}
        />
        <StatCard
          label="Capacity filled"
          value={`${fill}%`}
          caption={`${state.registrations.length} of ${capacity} seats`}
          icon={<Ticket className="size-4" />}
        />
        <StatCard
          label="Active events"
          value={state.events.filter((e) => e.status === "PUBLISHED").length}
          caption="Currently published"
          icon={<BarChart3 className="size-4" />}
        />
        <StatCard
          label="Events tracked"
          value={state.events.length}
          caption="Drafts, live and cancelled"
          icon={<CalendarDays className="size-4" />}
        />
      </div>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className="ds-card">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-[16px] font-normal">Registrations over time</h3>
              <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                Real sign-ups per day, last {range} days.
              </p>
            </div>
            <span className="rounded-full bg-[#f1f9c4] px-2.5 py-1 font-mono text-[9.5px] text-[#3f5210]">
              {inRange} in range
            </span>
          </div>
          <div className="flex h-52 items-end gap-1.5">
            {buckets.map((bucket, i) => (
              <div
                key={bucket.key}
                className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                title={`${bucket.label}: ${bucket.count}`}
              >
                <span className="font-mono text-[9px] text-[var(--muted)] opacity-0 transition group-hover:opacity-100">
                  {bucket.count || ""}
                </span>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{
                    height: `${Math.max(2, (bucket.count / maxBucket) * 100)}%`,
                  }}
                  transition={{ duration: 0.45, delay: i * 0.02 }}
                  className={cn(
                    "w-full rounded-t-md",
                    bucket.count === maxBucket && bucket.count > 0
                      ? "bg-[var(--teal-dark)]"
                      : "bg-[#cfe2df]",
                  )}
                />
                <span className="truncate text-[8px] text-[var(--muted)]">
                  {range <= 14
                    ? bucket.label.split(" ")[1]
                    : bucket.label.split(" ")[0][0]}
                </span>
              </div>
            ))}
          </div>
          {!inRange && (
            <p className="mt-3 text-center text-[11px] text-[var(--muted)]">
              No registrations in this range yet — publish and share an event
              to start momentum.
            </p>
          )}
        </section>

        <div className="space-y-4">
          <section className="ds-card">
            <h3 className="mb-3 text-[16px] font-normal">Fill by event</h3>
            {perEvent.map(({ event, count, percent }) => (
              <div key={event.id} className="mb-3.5 last:mb-0">
                <div className="mb-1.5 flex items-center justify-between text-[11.5px]">
                  <Link
                    href={`/events/${event.id}`}
                    className="truncate font-medium hover:text-[var(--teal-dark)]"
                  >
                    {event.name}
                  </Link>
                  <span className="font-mono text-[10px] text-[var(--muted)]">
                    {count} · {percent}%
                  </span>
                </div>
                <Progress value={percent} max={100} />
              </div>
            ))}
            {!perEvent.length && (
              <p className="text-[11px] text-[var(--muted)]">No events yet.</p>
            )}
          </section>

          <section className="ds-card">
            <h3 className="mb-3 text-[16px] font-normal">Top ticket categories</h3>
            {tickets.map((ticket) => (
              <div
                key={ticket.name}
                className="flex items-center justify-between border-b border-[#e2e2de] py-2 text-[11.5px] last:border-0"
              >
                <span className="min-w-0 flex-1 truncate">{ticket.name}</span>
                <span className="font-mono text-[10px] text-[var(--muted)]">
                  {ticket.count} / {ticket.capacity}
                </span>
              </div>
            ))}
            {!tickets.length && (
              <p className="text-[11px] text-[var(--muted)]">
                Ticket categories will appear here.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
