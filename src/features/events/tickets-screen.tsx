"use client";
import { useState } from "react";
import { Pencil, Plus, Ticket } from "lucide-react";
import type { EventItem, TicketCategory } from "@/lib/types";
import { usePlatform } from "@/lib/store";
import { Button, Field, Input, Textarea } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/overlays";
import { useToast } from "@/components/ui/feedback";

const accents = ["#7cc4bd", "#e2a83c", "#b09be8"];

export function TicketsScreen({ event }: { event: EventItem }) {
  const { state, updateEvent } = usePlatform();
  const toast = useToast();
  const [tickets, setTickets] = useState(event.tickets);
  const [editing, setEditing] = useState<TicketCategory | null>(null);
  const registrations = state.registrations.filter(
    (r) => r.eventId === event.id,
  );
  function commit(next: TicketCategory[]) {
    setTickets(next);
    updateEvent(event.id, { tickets: next });
  }
  function save() {
    if (!editing || editing.name.trim().length < 2 || editing.capacity < 1)
      return;
    commit(
      tickets.some((t) => t.id === editing.id)
        ? tickets.map((t) => (t.id === editing.id ? editing : t))
        : [...tickets, editing],
    );
    setEditing(null);
    toast("Ticket category saved");
  }
  return (
    <div>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-[24px] font-extrabold tracking-[-.022em]">
            Tickets & capacity
          </h2>
          <p className="mt-1 text-[12px] text-[var(--muted)]">
            All registrations are free. Categories help you plan the right room
            for everyone.
          </p>
        </div>
        <Button
          onClick={() =>
            setEditing({
              id: `tkt_${Date.now()}`,
              name: "",
              description: "",
              capacity: 50,
              position: tickets.length,
            })
          }
          icon={<Plus className="size-4" />}
        >
          Add category
        </Button>
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl border border-[var(--line-soft)] bg-white p-4 sm:grid-cols-2">
        <Field
          label="Maximum event capacity"
          hint="Registration closes automatically at this limit."
        >
          <Input
            type="number"
            min={1}
            value={event.capacity}
            onChange={(e) =>
              updateEvent(event.id, { capacity: Number(e.target.value) })
            }
          />
        </Field>
        <Field label="Registration window">
          <div className="flex gap-2">
            <Input
              type="date"
              value={event.registrationStart}
              onChange={(e) =>
                updateEvent(event.id, { registrationStart: e.target.value })
              }
            />
            <Input
              type="date"
              value={event.registrationEnd}
              onChange={(e) =>
                updateEvent(event.id, { registrationEnd: e.target.value })
              }
            />
          </div>
        </Field>
      </div>

      {tickets.reduce((sum, t) => sum + t.capacity, 0) > event.capacity && (
        <p className="mt-4 rounded-2xl bg-[#f6dfb3] px-4 py-3 text-[12px] text-[#7a5410]" role="alert">
          Category capacities add up to {tickets.reduce((sum, t) => sum + t.capacity, 0)} — more than the event maximum of {event.capacity}. Registration stops at the event maximum regardless.
        </p>
      )}
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tickets.map((ticket, i) => {
          const count = registrations.filter(
            (r) => r.ticketId === ticket.id,
          ).length;
          const percent = Math.min(
            100,
            Math.round((count / Math.max(1, ticket.capacity)) * 100),
          );
          const accent = accents[i % accents.length];
          return (
            <div
              key={ticket.id}
              className="card-soft flex flex-col p-5"
              style={{ borderTop: `3px solid ${accent}` }}
            >
              <div className="flex items-start justify-between">
                <span
                  className="grid size-10 place-items-center rounded-xl"
                  style={{ background: `${accent}26`, color: "#3b3b43" }}
                >
                  <Ticket className="size-4" />
                </span>
                {i === 1 && (
                  <span className="rounded-full bg-[#fdf1d8] px-2.5 py-1 font-mono text-[8.5px] uppercase tracking-[.12em] text-[#8a5b10]">
                    Popular
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-[19px] font-bold tracking-[-.02em]">
                {ticket.name}
              </h3>
              <p className="mt-1 min-h-10 text-[11.5px] leading-relaxed text-[var(--muted)]">
                {ticket.description}
              </p>
              <p className="my-4 text-[30px] font-extrabold leading-none tracking-[-.03em]">
                Free{" "}
                <span className="font-sans text-[11px] font-normal text-[var(--muted)]">
                  / participant
                </span>
              </p>
              <div className="mb-1.5 flex justify-between font-mono text-[9.5px] text-[var(--muted)]">
                <span>Registered</span>
                <span>
                  {count} / {ticket.capacity} · {percent}%
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#ecebe7]">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${percent}%`, background: accent }}
                />
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="mt-5 w-full"
                onClick={() => setEditing(ticket)}
                icon={<Pencil className="size-3.5" />}
              >
                Edit category
              </Button>
            </div>
          );
        })}
      </div>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={
          tickets.some((t) => t.id === editing?.id)
            ? "Edit ticket category"
            : "Add ticket category"
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={save}>Save category</Button>
          </>
        }
      >
        {editing && (
          <>
            <Field label="Category name">
              <Input
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
                placeholder="e.g. Student pass"
              />
            </Field>
            <div className="mt-4">
              <Field label="Description">
                <Textarea
                  value={editing.description}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                  rows={3}
                />
              </Field>
            </div>
            <div className="mt-4">
              <Field
                label="Capacity"
                hint="Combined category capacities should not exceed the event maximum."
              >
                <Input
                  type="number"
                  min={1}
                  value={editing.capacity}
                  onChange={(e) =>
                    setEditing({ ...editing, capacity: Number(e.target.value) })
                  }
                />
              </Field>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
