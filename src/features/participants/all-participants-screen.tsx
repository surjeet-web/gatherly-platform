"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Search, Users } from "lucide-react";
import { usePlatform } from "@/lib/store";
import { Avatar, Button } from "@/components/ui/primitives";
import { PageHeader, Pagination } from "@/components/ui/navigation";
import { downloadFile, formatDate, toCsv } from "@/lib/utils";
import type { Registration } from "@/lib/types";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

export function AllParticipantsScreen() {
  const { state } = usePlatform();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const rows = useMemo(
    () =>
      state.registrations.filter(
        (r) =>
          `${r.name} ${r.email} ${r.phone}`
            .toLowerCase()
            .includes(query.toLowerCase()) &&
          (eventFilter === "ALL" || r.eventId === eventFilter),
      ),
    [state.registrations, query, eventFilter],
  );
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = rows.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const events = Array.from(
    new Map(rows.map((r) => [r.eventId, r.eventId])).keys(),
  );

  function exportAll() {
    downloadFile(
      "\uFEFF" +
        toCsv(
          rows.map((r) => ({
            ID: r.id,
            Name: r.name,
            Email: r.email,
            Phone: r.phone,
            Event: state.events.find((e) => e.id === r.eventId)?.name || "",
            Registered: r.createdAt,
          })),
        ),
      "all-participants.csv",
    );
    toast("Participant export downloaded");
  }

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Everyone who said yes"
        description="All registrations across your organization, in one calm table."
        actions={
          <Button onClick={exportAll} icon={<Download className="size-4" />}>
            Export all
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 overflow-x-auto rounded-full bg-[#f0eeea] p-1 text-[12px]">
          <button
            onClick={() => {
              setEventFilter("ALL");
              setPage(1);
            }}
            className={cn(
              "whitespace-nowrap rounded-full px-4 py-1.5 transition",
              eventFilter === "ALL"
                ? "bg-white font-semibold shadow-sm"
                : "text-[var(--muted)]",
            )}
          >
            All events
            <span className="ml-1.5 font-mono text-[9px] opacity-60">
              {state.registrations.length}
            </span>
          </button>
          {events.slice(0, 3).map((id) => {
            const event = state.events.find((e) => e.id === id);
            return (
              <button
                key={id}
                onClick={() => {
                  setEventFilter(id);
                  setPage(1);
                }}
                className={cn(
                  "whitespace-nowrap rounded-full px-4 py-1.5 transition",
                  eventFilter === id
                    ? "bg-white font-semibold shadow-sm"
                    : "text-[var(--muted)]",
                )}
              >
                {event?.name || "Event"}
              </button>
            );
          })}
        </div>
        <label className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-white px-3.5 py-2 text-[12px] text-[var(--muted)]">
          <Search className="size-3.5" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            className="w-48 bg-transparent text-[12px] text-[var(--foreground)] outline-none"
            placeholder="Search name, email, or phone..."
          />
        </label>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-[var(--line-soft)] bg-white">
        <div className="scroll-x">
          <table className="w-full min-w-[840px] border-collapse text-left">
            <thead>
              <tr className="table-head">
                <th className="px-4 py-3">Participant ↕</th>
                <th className="px-3 py-3">Event ↕</th>
                <th className="px-3 py-3">Ticket ↕</th>
                <th className="px-3 py-3">Registered ↕</th>
                <th className="w-20 px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const event = state.events.find((e) => e.id === r.eventId);
                const ticket = event?.tickets.find((t) => t.id === r.ticketId);
                return (
                  <tr
                    key={r.id}
                    className="border-t border-[var(--line-soft)] transition hover:bg-[#faf9f7]"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar name={r.name} />
                        <div>
                          <b className="block text-[13px]">{r.name}</b>
                          <span className="text-[11px] text-[var(--muted)]">
                            {r.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <Link
                        href={`/events/${r.eventId}/participants`}
                        className="text-[12.5px] font-medium hover:text-[var(--teal)]"
                      >
                        {event?.name || "—"}
                      </Link>
                      <div className="text-[10.5px] text-[var(--muted)]">
                        {event ? formatDate(event.date) : ""}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className="rounded-full px-2.5 py-1 text-[10.5px] font-medium"
                        style={{
                          background: "#ece5fb",
                          color: "#5b4a8a",
                        }}
                      >
                        {ticket?.name || "General"}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-[12px] text-[var(--muted)]">
                      {formatDate(r.createdAt)}
                    </td>
                    <td className="px-3 py-3.5">
                      <Link
                        href={`/events/${r.eventId}/participants`}
                        className="rounded-lg border border-[var(--line)] px-2.5 py-1 text-[11px] font-medium transition hover:border-[var(--ink-900)]"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {!visible.length && (
                <tr>
                  <td colSpan={5} className="px-6 py-16 text-center">
                    <Users className="mx-auto size-6 text-[var(--teal)]" />
                    <p className="mt-2 text-[13px] font-semibold">
                      No registrations yet
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      Share your public event page to welcome your first
                      participant.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <Pagination page={currentPage} pages={pages} onChange={setPage} />
    </div>
  );
}
