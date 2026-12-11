import Link from "next/link";
import { ArrowUpRight, MapPin, Ticket, Users } from "lucide-react";
import type { EventItem, Registration } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Progress } from "@/components/ui/primitives";

const accents = ["#e2a83c", "#7cc4bd", "#b09be8"];

export function EventCard({
  event,
  registrations,
}: {
  event: EventItem;
  registrations: Registration[];
}) {
  const count = registrations.filter((r) => r.eventId === event.id).length;
  const percent = Math.min(
    100,
    Math.round((count / Math.max(1, event.capacity)) * 100),
  );
  const accent = accents[event.banner % accents.length];
  return (
    <Link
      href={`/events/${event.id}`}
      className="group flex flex-col rounded-2xl bg-[#fafaf8] p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[var(--lime-soft)] hover:shadow-[0_10px_28px_-16px_rgba(0,0,0,.25)]"
    >
      <div className="flex items-start justify-between gap-3 pb-0">
        <div className="flex items-center gap-3">
          <span
            className="grid size-11 shrink-0 place-items-center rounded-xl text-[12px] font-extrabold"
            style={{ background: `${accent}26`, color: "#3b3b43" }}
          >
            {new Date(event.date).getDate()}
          </span>
          <div>
            <p className="font-mono text-[9px] uppercase tracking-[.16em] text-[var(--muted)]">
              {formatDate(event.date, { month: "short", year: "numeric" })}
            </p>
            <span
              className={
                event.status === "PUBLISHED"
                  ? "mt-0.5 inline-block rounded-full bg-[#dcf0ee] px-2 py-0.5 text-[9.5px] font-semibold text-[#245957]"
                  : event.status === "DRAFT"
                    ? "mt-0.5 inline-block rounded-full bg-[#fdf1d8] px-2 py-0.5 text-[9.5px] font-semibold text-[#8a5b10]"
                    : "mt-0.5 inline-block rounded-full bg-[#fbe9e5] px-2 py-0.5 text-[9.5px] font-semibold text-[#a33a25]"
              }
            >
              {event.status}
            </span>
          </div>
        </div>
        <ArrowUpRight className="size-4 text-[var(--muted)] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <h3 className="text-[14px] font-medium leading-snug tracking-[-.01em]">
          {event.name}
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
          <MapPin className="size-3" />
          {event.venue}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
          <Users className="size-3" />
          {count} registered
          <span className="text-[var(--line-strong)]">·</span>
          <Ticket className="size-3" />
          {event.tickets.length} {event.tickets.length === 1 ? "type" : "types"}
        </p>

        <div className="mt-auto pt-4">
          <div className="mb-1.5 flex items-center justify-between font-mono text-[9.5px] text-[var(--muted)]">
            <span>Capacity</span>
            <span>
              {count} / {event.capacity}
            </span>
          </div>
          <Progress value={percent} tone="purple" />
          <div className="mt-3 flex items-center justify-between">
            <div className="flex -space-x-1.5">
              {registrations
                .filter((r) => r.eventId === event.id)
                .slice(0, 3)
                .map((r) => (
                  <span
                    key={r.id}
                    className="grid size-6 place-items-center rounded-full bg-[#ece5fb] text-[8px] font-bold text-[#5b4a8a] ring-2 ring-white"
                    title={r.name}
                  >
                    {r.name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                ))}
              {!count && (
                <span className="text-[10px] text-[var(--muted)]">
                  No registrations yet
                </span>
              )}
            </div>
            <span className="font-mono text-[9.5px] text-[var(--muted)]">
              {event.mode === "OFFLINE" ? "In person" : "Online"}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
