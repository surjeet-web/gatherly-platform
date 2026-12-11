"use client";
import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Mail,
  Search,
  Users,
} from "lucide-react";
import type { EventItem } from "@/lib/types";
import { usePlatform } from "@/lib/store";
import { Avatar, Button } from "@/components/ui/primitives";
import { Pagination } from "@/components/ui/navigation";
import { Modal } from "@/components/ui/overlays";
import { downloadFile, formatDate, toCsv } from "@/lib/utils";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

export function ParticipantsScreen({ event }: { event: EventItem }) {
  const { state } = usePlatform();
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [ticket, setTicket] = useState("ALL");
  const [date, setDate] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<string | null>(null);

  const all = state.registrations.filter((r) => r.eventId === event.id);
  const rows = useMemo(
    () =>
      all.filter(
        (r) =>
          (!query ||
            `${r.name} ${r.email} ${r.phone}`
              .toLowerCase()
              .includes(query.toLowerCase())) &&
          (ticket === "ALL" || r.ticketId === ticket) &&
          (!date || r.createdAt.slice(0, 10) === date),
      ),
    [all, query, ticket, date],
  );
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = rows.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );
  const current = all.find((r) => r.id === detail);
  const ticketName = (id: string) =>
    event.tickets.find((t) => t.id === id)?.name || "General";

  function exportCsv() {
    const data = rows.map((r) => ({
      "Registration ID": r.id,
      Name: r.name,
      Email: r.email,
      Phone: r.phone,
      Ticket: ticketName(r.ticketId),
      Registered: r.createdAt,
      ...Object.fromEntries(r.answers.map((a) => [a.label, a.value])),
    }));
    downloadFile("\uFEFF" + toCsv(data), `${event.slug}-participants.csv`);
    toast("Participant CSV downloaded");
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[24px] font-extrabold tracking-[-.022em]">
            Participants
          </h2>
          <p className="mt-1 text-[12px] text-[var(--muted)]">
            Everyone who said yes — {rows.length} of {all.length} registrations.
          </p>
        </div>
        {selected.length > 0 && (
          <a
            href={`mailto:?bcc=${all.filter((r) => selected.includes(r.id)).map((r) => r.email).filter(Boolean).join(",")}`}
            className="ds-btn-light"
          >
            <Mail className="size-4" /> Email selected ({selected.length})
          </a>
        )}
        <Button
          onClick={exportCsv}
          variant="secondary"
          icon={<Download className="size-4" />}
        >
          Export CSV
        </Button>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-[#f0eeea] p-1 text-[12px]">
          {[
            ["ALL", "All", all.length],
            ...event.tickets.slice(0, 3).map((t) => [
              t.id,
              t.name,
              all.filter((r) => r.ticketId === t.id).length,
            ]),
          ].map(([value, label, count]) => (
            <button
              key={String(value)}
              onClick={() => {
                setTicket(String(value));
                setPage(1);
              }}
              className={cn(
                "rounded-full px-4 py-1.5 transition",
                ticket === value
                  ? "bg-white font-semibold shadow-sm"
                  : "text-[var(--muted)] hover:text-[var(--foreground)]",
              )}
            >
              {String(label)}
              <span className="ml-1.5 font-mono text-[9px] opacity-60">
                {count}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-white px-3.5 py-2 text-[12px] text-[var(--muted)]">
            <Search className="size-3.5" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              className="w-40 bg-transparent text-[12px] text-[var(--foreground)] outline-none"
              placeholder="Search..."
            />
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-[var(--line)] bg-white px-3 py-2 text-[11.5px] outline-none"
          />
          {(query || date || ticket !== "ALL") && (
            <button
              onClick={() => {
                setQuery("");
                setDate("");
                setTicket("ALL");
              }}
              className="text-[11px] font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border border-[var(--line-soft)] bg-white">
        <div className="scroll-x">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="table-head">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all participants"
                    checked={
                      visible.length > 0 &&
                      visible.every((r) => selected.includes(r.id))
                    }
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? Array.from(
                              new Set([...selected, ...visible.map((r) => r.id)]),
                            )
                          : selected.filter(
                              (id) => !visible.some((r) => r.id === id),
                            ),
                      )
                    }
                    className="size-4 rounded accent-[var(--teal)]"
                  />
                </th>
                <th className="px-3 py-3">Participant ↕</th>
                <th className="px-3 py-3">Ticket ↕</th>
                <th className="px-3 py-3">Answer snapshot ↕</th>
                <th className="px-3 py-3">Registered</th>
                <th className="w-16 px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const answer = r.answers[0];
                const checked = selected.includes(r.id);
                return (
                  <tr
                    key={r.id}
                    className="border-t border-[var(--line-soft)] transition hover:bg-[#faf9f7]"
                  >
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${r.name}`}
                        checked={checked}
                        onChange={() =>
                          setSelected((list) =>
                            checked
                              ? list.filter((id) => id !== r.id)
                              : [...list, r.id],
                          )
                        }
                        className={cn(
                          "size-4 rounded accent-[var(--teal)]",
                          checked && "outline outline-1 outline-[var(--teal)]",
                        )}
                      />
                    </td>
                    <td className="px-3 py-3.5">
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
                      <div className="text-[12.5px]">{ticketName(r.ticketId)}</div>
                      <div className="text-[10.5px] text-[var(--muted)]">
                        {r.phone || "No phone"}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#ece5fb] text-[10px] font-bold text-[#5b4a8a]">
                          {event.logo || event.name.slice(0, 2)}
                        </span>
                        <span>
                          <b className="block max-w-[240px] truncate text-[12.5px]">
                            {answer?.value || ticketName(r.ticketId)}
                          </b>
                          <span className="text-[10.5px] text-[var(--muted)]">
                            {answer?.label || "Registration answer"}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-[12px] text-[var(--muted)]">
                      {formatDate(r.createdAt)}
                    </td>
                    <td className="px-3 py-3.5">
                      <button
                        onClick={() => setDetail(r.id)}
                        className="rounded-lg border border-[var(--line)] px-2.5 py-1 text-[11px] font-medium transition hover:border-[var(--ink-900)]"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!visible.length && (
                <tr>
                  <td colSpan={6} className="px-6 py-14 text-center">
                    <Users className="mx-auto size-6 text-[var(--teal)]" />
                    <p className="mt-2 text-[13px] font-semibold">
                      No participants match
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--muted)]">
                      Try clearing a filter or share your event page.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="pt-3 text-[11px] text-[var(--muted)]">
          {selected.length
            ? `${selected.length} selected · ${all.length} total participants`
            : "Select participants to email or export them in bulk."}
        </p>
        <Pagination page={currentPage} pages={pages} onChange={setPage} />
      </div>

      <Modal
        open={!!current}
        onClose={() => setDetail(null)}
        title="Participant record"
        size="lg"
      >
        {current && (
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-lg border border-[var(--line-soft)] text-[var(--muted)]">
                  ⤢
                </span>
                <div className="text-[12px]">
                  <span className="text-[var(--muted)]">Participants / </span>
                  <span className="font-medium">{current.name}</span>
                </div>
              </div>
            </div>
            <h2 className="mt-5 text-[26px] font-extrabold tracking-[-.025em]">
              {current.name}
            </h2>

            <div className="mt-5 grid gap-x-4 gap-y-3 text-[13px] sm:grid-cols-[110px_1fr] sm:items-center">
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <span>✦</span> Status
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcf0ee] px-3 py-1 text-[12px] font-medium text-[#245957]">
                  <span className="size-1.5 rounded-full bg-[#2f6f6d]" />
                  Registered
                </span>
              </div>
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <span>👤</span> Ticket
              </div>
              <div>
                <span className="inline-flex items-center gap-2 rounded-lg border border-[var(--line)] px-2 py-1">
                  <span className="grid size-6 place-items-center rounded bg-[var(--ink-900)] text-[10px] text-white">
                    {current.name.slice(0, 1)}
                  </span>
                  {ticketName(current.ticketId)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <span>📅</span> Registered
              </div>
              <div>{formatDate(current.createdAt)}</div>
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <span>✉️</span> Email
              </div>
              <div>{current.email || "Not provided"}</div>
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <span>📞</span> Phone
              </div>
              <div>{current.phone || "Not provided"}</div>
              <div className="flex items-center gap-2 text-[var(--muted)]">
                <span>🏷️</span> Event
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-md bg-[#fbe9e5] px-2.5 py-1 text-[12px] font-medium text-[#991b1b]">
                  {event.name}
                </span>
                <span className="rounded-md bg-[#dcf0ee] px-2.5 py-1 text-[12px] font-medium text-[#245957]">
                  {event.category}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-[var(--line-soft)] p-4 text-[12.5px] leading-[1.7] text-[#4a4a4a]">
              {current.answers.length
                ? "Answers below are exactly what the participant submitted on the registration form."
                : "This participant registered with the default fields only."}
            </div>

            <h3 className="mt-6 flex items-center gap-2 text-[13px] font-semibold">
              <span>☰</span> Form answers
              <span className="grid size-5 place-items-center rounded-full bg-[var(--ink-900)] text-[9px] text-white">
                {current.answers.length}
              </span>
            </h3>
            <div className="mt-2 overflow-hidden rounded-xl border border-[var(--line-soft)]">
              <div className="grid grid-cols-[1fr_1.4fr] bg-[#faf9f7] px-4 py-2.5 font-mono text-[9.5px] uppercase tracking-[.12em] text-[var(--muted)]">
                <span>Question</span>
                <span>Answer</span>
              </div>
              {current.answers.map((answer) => (
                <div
                  key={answer.fieldId}
                  className="grid grid-cols-[1fr_1.4fr] border-t border-[var(--line-soft)] px-4 py-3 text-[12px]"
                >
                  <span className="text-[var(--muted)]">{answer.label}</span>
                  <span className="font-medium">{answer.value}</span>
                </div>
              ))}
              {!current.answers.length && (
                <p className="px-4 py-5 text-[11.5px] text-[var(--muted)]">
                  No additional answers.
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <span className="font-mono text-[10px] text-[var(--muted)]">
                {current.id}
              </span>
              <Button
                variant="secondary"
                size="sm"
                icon={<Download className="size-3.5" />}
                onClick={() => {
                  downloadFile(
                    "\uFEFF" +
                      toCsv([
                        {
                          "Registration ID": current.id,
                          Name: current.name,
                          Email: current.email,
                          Phone: current.phone,
                          Ticket: ticketName(current.ticketId),
                          Registered: current.createdAt,
                          "Checked in": current.checkedInAt ?? "",
                          ...Object.fromEntries(current.answers.map((a) => [a.label, a.value])),
                        },
                      ]),
                    `${current.id}-record.csv`,
                  );
                  toast("Participant record exported");
                }}
              >
                Export record
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
