"use client";
import { usePlatform } from "@/lib/store";
import { EventShell } from "@/features/events/event-shell";
import { EventOverview } from "@/features/events/event-overview";
import { LandingBuilder } from "@/features/events/landing-builder";
import { FormBuilder } from "@/features/events/form-builder";
import { TicketsScreen } from "@/features/events/tickets-screen";
import { ParticipantsScreen } from "@/features/events/participants-screen";
import { EventSettings } from "@/features/events/event-settings";
import { Button } from "@/components/ui/primitives";
import Link from "next/link";

export function EventWorkspaceView({
  id,
  view,
}: {
  id: string;
  view:
    | "overview"
    | "landing"
    | "form"
    | "tickets"
    | "participants"
    | "settings";
}) {
  const { state } = usePlatform();
  const event = state.events.find((e) => e.id === id);
  if (!event)
    return (
      <div className="surface p-10 text-center">
        <h1 className="font-display text-3xl">Event not found</h1>
        <p className="mt-2 text-xs text-[var(--muted)]">
          It may have been deleted or belongs to another organization.
        </p>
        <Link href="/events">
          <Button className="mt-5">Back to events</Button>
        </Link>
      </div>
    );

  if (view === "landing") return <LandingBuilder event={event} />;
  if (view === "form") return <FormBuilder event={event} />;

  return (
    <EventShell event={event}>
      {view === "overview" ? (
        <EventOverview event={event} />
      ) : view === "tickets" ? (
        <TicketsScreen event={event} />
      ) : view === "participants" ? (
        <ParticipantsScreen event={event} />
      ) : (
        <EventSettings event={event} />
      )}
    </EventShell>
  );
}
