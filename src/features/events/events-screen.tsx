"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  LayoutGrid,
  List,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { usePlatform } from "@/lib/store";
import { Button } from "@/components/ui/primitives";
import { PageHeader, Tabs } from "@/components/ui/navigation";
import { EmptyState, useToast } from "@/components/ui/feedback";
import { EventCard } from "@/components/features/event-card";
import { formatDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

export function EventsScreen() {
  const { state } = usePlatform();
  const toast = useToast();
  const [tab, setTab] = useState("ALL");
  const [query, setQuery] = useState("");
  const [hidePast, setHidePast] = useState(false);
  const [view, setView] = useState<"grid" | "list">("grid");

  const filtered = useMemo(
    () =>
      state.events.filter(
        (e) =>
          (tab === "ALL" || e.status === tab) &&
          e.name.toLowerCase().includes(query.toLowerCase()) &&
          (!hidePast || +new Date(e.date) >= Date.now() - 86400000),
      ),
    [state.events, tab, query, hidePast],
  );

  return (
    <div>
      <PageHeader
        eyebrow="Portfolio"
        title="Every gathering"
        description="From first spark to final applause — manage every moment in one place."
        actions={
          <>
            <div className="flex items-center gap-1 rounded-full bg-[#e9e8e4] p-1">
              <button
                onClick={() => setView("grid")}
                aria-label="Grid view"
                className={cn(
                  "view-btn grid size-9 place-items-center rounded-full text-[var(--muted)]",
                  view === "grid" && "is-active",
                )}
              >
                <LayoutGrid className="size-4" />
              </button>
              <button
                onClick={() => setView("list")}
                aria-label="List view"
                className={cn(
                  "view-btn grid size-9 place-items-center rounded-full text-[var(--muted)]",
                  view === "list" && "is-active",
                )}
              >
                <List className="size-4" />
              </button>
            </div>
            <Link href="/events/new">
              <button className="group flex items-center gap-2 rounded-full bg-[var(--teal)] px-5 py-3 text-[12.5px] font-semibold text-white shadow-[0_16px_32px_-16px_rgba(47,111,109,.85)] transition-all duration-300 hover:-translate-y-0.5">
                <Plus className="size-4 transition-transform duration-300 group-hover:rotate-90" />
                Add new event
              </button>
            </Link>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--line-soft)] bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 size-4 text-[var(--muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 w-full rounded-full border border-[var(--line-soft)] bg-[#f7f6f3] pl-9 pr-3 text-[12px] outline-none focus:border-[var(--teal)]"
            placeholder="Search events…"
          />
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-[var(--line-soft)] px-3.5 py-2 text-[12px] font-medium">
          <span className="text-[var(--muted)]">Status</span>
          <select
            value={tab}
            onChange={(e) => setTab(e.target.value)}
            className="bg-transparent text-[12px] font-semibold outline-none"
          >
            <option value="ALL">Everyone</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <label className="flex cursor-pointer select-none items-center gap-2.5 px-1">
          <button
            role="switch"
            aria-checked={hidePast}
            aria-label="Hide completed events"
            onClick={() => setHidePast((v) => !v)}
            className={cn(
              "relative h-[19px] w-[34px] rounded-full transition-colors",
              hidePast ? "bg-[var(--teal)]" : "bg-[#e3e2df]",
            )}
          >
            <span
              className={cn(
                "absolute left-[2px] top-[2px] size-[15px] rounded-full bg-white shadow transition-transform",
                hidePast && "translate-x-[15px]",
              )}
            />
          </button>
          <span className="text-[12px] text-[var(--muted)]">Hide completed</span>
        </label>
        <div className="ml-auto flex items-center gap-2">
          <button
            className="flex items-center gap-2 rounded-full border border-[var(--line)] px-4 py-2 text-[12px] font-semibold transition hover:border-[var(--ink-900)]"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(`${window.location.origin}/`);
                toast("Public link copied to clipboard");
              } catch {
                toast("Could not copy the link — copy it from your browser address bar.", "error");
              }
            }}
          >
            <Users className="size-3.5" /> Invite people
          </button>
        </div>
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        items={[
          { label: "All events", value: "ALL", count: state.events.length },
          {
            label: "Published",
            value: "PUBLISHED",
            count: state.events.filter((e) => e.status === "PUBLISHED").length,
          },
          {
            label: "Drafts",
            value: "DRAFT",
            count: state.events.filter((e) => e.status === "DRAFT").length,
          },
          {
            label: "Cancelled",
            value: "CANCELLED",
            count: state.events.filter((e) => e.status === "CANCELLED").length,
          },
        ]}
        className="mb-5"
      />

      {filtered.length ? (
        view === "grid" ? (
          <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                registrations={state.registrations}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line-soft)] bg-white">
            {filtered.map((event, i) => {
              const count = state.registrations.filter(
                (r) => r.eventId === event.id,
              ).length;
              return (
                <Link
                  key={event.id}
                  href={`/events/${event.id}`}
                  className={cn(
                    "flex flex-wrap items-center gap-4 px-4 py-3.5 transition hover:bg-[#faf9f7]",
                    i > 0 && "border-t border-[var(--line-soft)]",
                  )}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#f4f3f1] text-[13px] font-bold">
                    {new Date(event.date).getDate()}
                  </span>
                  <div className="min-w-[180px] flex-1">
                    <b className="block text-[13.5px]">{event.name}</b>
                    <span className="text-[11px] text-[var(--muted)]">
                      {formatDate(event.date)} · {event.venue}
                    </span>
                  </div>
                  <span
                    className={
                      event.status === "PUBLISHED"
                        ? "rounded-full bg-[#dcf0ee] px-2.5 py-1 text-[10px] font-semibold text-[#245957]"
                        : event.status === "DRAFT"
                          ? "rounded-full bg-[#fdf1d8] px-2.5 py-1 text-[10px] font-semibold text-[#8a5b10]"
                          : "rounded-full bg-[#fbe9e5] px-2.5 py-1 text-[10px] font-semibold text-[#a33a25]"
                    }
                  >
                    {event.status}
                  </span>
                  <span className="w-24 text-right font-mono text-[11px] text-[var(--muted)]">
                    {count} / {event.capacity}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--muted)]">
                    {event.tickets.length} ticket types
                  </span>
                </Link>
              );
            })}
          </div>
        )
      ) : (
        <div className="surface">
          <EmptyState
            icon={<CalendarDays className="size-7" />}
            title="No events match"
            description="Try another search or status filter. Your next great gathering is still ahead."
            action={
              <Link href="/events/new">
                <Button>Create an event</Button>
              </Link>
            }
          />
        </div>
      )}
    </div>
  );
}
