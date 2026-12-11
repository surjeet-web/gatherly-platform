"use client";
import Link from "next/link";
import {
  ArrowRight,
  Download,
  CheckCircle2,
  FormInput,
  Layers,
  Ticket,
  Users,
} from "lucide-react";
import type { EventItem } from "@/lib/types";
import { usePlatform } from "@/lib/store";
import { Avatar, Button, Progress } from "@/components/ui/primitives";
import { StatCard } from "@/components/ui/data-display";
import { downloadFile, timeAgo, toCsv } from "@/lib/utils";

export function EventOverview({ event }: { event: EventItem }) {
  const { state } = usePlatform();
  const registrations = state.registrations.filter(
    (r) => r.eventId === event.id,
  );
  const remaining = event.capacity - registrations.length;
  const percent = Math.min(100, Math.round((registrations.length / Math.max(1, event.capacity)) * 100));
  const DAY_MS = 86400000;
  const recent7 = registrations.filter((r) => +new Date(r.createdAt) >= Date.now() - 7 * DAY_MS).length;
  const prior7 = registrations.filter((r) => {
    const t = +new Date(r.createdAt);
    return t >= Date.now() - 14 * DAY_MS && t < Date.now() - 7 * DAY_MS;
  }).length;
  const weekTrend = prior7 > 0 ? `${recent7 >= prior7 ? "↗" : "↘"} ${Math.abs(Math.round(((recent7 - prior7) / prior7) * 100))}% this week` : undefined;
  const checkedInCount = registrations.filter((r) => r.checkedInAt).length;
  const dailyCounts = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(Date.now() - (6 - i) * DAY_MS);
    const key = day.toISOString().slice(0, 10);
    return {
      label: day.toLocaleDateString("en-US", { weekday: "narrow" }),
      value: registrations.filter((r) => r.createdAt.startsWith(key)).length,
    };
  });
  const dailyMax = Math.max(1, ...dailyCounts.map((d) => d.value));
  function exportCsv() {
    const rows = registrations.map((r) => ({
      "Registration ID": r.id,
      Name: r.name,
      Email: r.email,
      Phone: r.phone,
      Ticket: event.tickets.find((t) => t.id === r.ticketId)?.name || "General",
      Registered: r.createdAt,
      "Checked in": r.checkedInAt ?? "",
      ...Object.fromEntries(r.answers.map((a) => [a.label, a.value])),
    }));
    downloadFile("\uFEFF" + toCsv(rows), `${event.slug}-participants.csv`);
  }
  const quick = [
    { href: "landing", label: "Edit landing page", icon: Layers },
    { href: "form", label: "Customize form", icon: FormInput },
    { href: "tickets", label: "Manage tickets", icon: Ticket },
    { href: "participants", label: "View participants", icon: Users },
  ];
  return (
    <div>
      <div className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registrations"
          value={registrations.length}
          caption="Total participants"
          icon={<Users className="size-4" />}
          trend={weekTrend}
        />
        <StatCard
          label="Seats remaining"
          value={remaining}
          caption={`${percent}% capacity filled`}
          icon={<Ticket className="size-4" />}
        />
        <StatCard
          label="Ticket categories"
          value={event.tickets.length}
          caption="All categories free"
          icon={<Layers className="size-4" />}
        />
        <StatCard
          label="Checked in"
          value={checkedInCount}
          caption="Marked at the door"
          icon={<CheckCircle2 className="size-4" />}
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <div className="surface p-5">
            <div className="mb-5 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-[17px] font-bold tracking-[-.02em]">
                  Registration activity
                </h3>
                <p className="text-[11px] text-[var(--muted)]">
                  A healthy rhythm of new sign-ups.
                </p>
              </div>
              <span className="rounded-full bg-[#dcf0ee] px-2.5 py-1 text-[10px] font-semibold text-[#245957]">
                Last 7 days
              </span>
            </div>
            <div className="flex h-44 items-end gap-3">
              {dailyCounts.map(({ label, value }, i) => (
                <div
                  key={i}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="font-mono text-[9px] text-[var(--muted)] opacity-0 transition group-hover:opacity-100">
                    {value}
                  </span>
                  <div
                    className="w-full max-w-8 rounded-t-md transition-colors"
                    style={{
                      height: `${(value / dailyMax) * 100}%`,
                      background: value === dailyMax && value > 0 ? "#2f6f6d" : "#dceceb",
                    }}
                  />
                  <span className="font-mono text-[8.5px] text-[var(--muted)]">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="surface p-5">
            <div className="mb-4 flex items-start justify-between">
              <h3 className="text-[17px] font-bold tracking-[-.02em]">
                Ticket breakdown
              </h3>
              <Link
                href={`/events/${event.id}/tickets`}
                className="text-[11.5px] font-semibold text-[var(--teal)]"
              >
                Manage →
              </Link>
            </div>
            {event.tickets.map((ticket) => {
              const count = registrations.filter(
                (r) => r.ticketId === ticket.id,
              ).length;
              return (
                <div key={ticket.id} className="mb-4 last:mb-0">
                  <div className="mb-1.5 flex justify-between text-[11.5px]">
                    <b>{ticket.name}</b>
                    <span className="font-mono text-[10px] text-[var(--muted)]">
                      {count} / {ticket.capacity}
                    </span>
                  </div>
                  <Progress value={count} max={ticket.capacity} />
                </div>
              );
            })}
          </div>
        </div>

        <aside className="space-y-5">
          <div className="surface p-5">
            <h3 className="mb-4 text-[17px] font-bold tracking-[-.02em]">
              Quick actions
            </h3>
            <div className="space-y-2">
              {quick.map((action) => (
                <Link
                  key={action.href}
                  href={`/events/${event.id}/${action.href}`}
                  className="flex min-h-10 items-center gap-3 rounded-lg border border-[var(--line-soft)] px-3 text-[12px] font-medium transition hover:border-[var(--line)] hover:bg-[#faf9f7]"
                >
                  <action.icon className="size-4 text-[var(--teal)]" />
                  {action.label}
                  <ArrowRight className="ml-auto size-3.5 text-[var(--muted)]" />
                </Link>
              ))}
            </div>
          </div>

          <div className="surface p-5">
            <div className="mb-2 flex items-start justify-between">
              <h3 className="text-[17px] font-bold tracking-[-.02em]">
                Latest participants
              </h3>
              <Link
                href={`/events/${event.id}/participants`}
                className="text-[var(--muted)]"
              >
                <ArrowRight className="size-4" />
              </Link>
            </div>
            {registrations.slice(0, 5).map((r) => (
              <div
                key={r.id}
                className="flex items-center gap-3 border-b border-[var(--line-soft)] py-2.5 last:border-0"
              >
                <Avatar name={r.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <b className="block truncate text-[11.5px]">{r.name}</b>
                  <span className="text-[10px] text-[var(--muted)]">
                    {timeAgo(r.createdAt)}
                  </span>
                </div>
                <span className="rounded-full bg-[#f0eeea] px-2 py-0.5 text-[9px] text-[var(--muted)]">
                  {event.tickets.find((t) => t.id === r.ticketId)?.name || "Free"}
                </span>
              </div>
            ))}
            {!registrations.length && (
              <p className="text-[11px] text-[var(--muted)]">
                Your first registration will appear here.
              </p>
            )}
          </div>

          <div className="surface p-4">
            <Button
              variant="secondary"
              className="w-full"
              icon={<Download className="size-4" />}
              onClick={exportCsv}
            >
              Export participant CSV
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
