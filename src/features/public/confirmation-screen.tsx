"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { motion } from "motion/react";
import { Check, Download } from "lucide-react";
import { usePlatform } from "@/lib/store";
import { Badge, Button } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import { apiUrl } from "@/lib/api-base";
import {
  dbEventToEventItem,
  dbRegistrationToRegistration,
  type DbEvent,
  type DbRegistration,
} from "@/lib/api-map";
import type { EventItem, Registration } from "@/lib/types";

export function ConfirmationScreen({ id }: { id: string }) {
  const { state } = usePlatform();
  const [qr, setQr] = useState("");
  const [fetched, setFetched] = useState<{
    registration: Registration;
    event: EventItem;
  } | null>(null);

  const localRegistration = state.registrations.find((r) => r.id === id);
  const localEvent = state.events.find(
    (e) => e.id === localRegistration?.eventId,
  );

  useEffect(() => {
    if (localRegistration && localEvent) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(apiUrl(`/api/registrations/${id}`), {
          credentials: "include",
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          registration: DbRegistration;
          event: DbEvent;
        };
        setFetched({
          registration: dbRegistrationToRegistration(data.registration),
          event: dbEventToEventItem(data.event),
        });
      } catch {
        /* stay on not-found state */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, localRegistration, localEvent]);

  const registration = localRegistration || fetched?.registration;
  const event = localEvent || fetched?.event;
  const ticket = event?.tickets.find((t) => t.id === registration?.ticketId);

  useEffect(() => {
    if (registration)
      QRCode.toDataURL(
        `${window.location.origin}/checkin/${registration.id}`,
        { width: 240, margin: 1 },
      ).then(setQr);
  }, [registration]);

  if (!registration || !event)
    return (
      <main className="grid min-h-screen place-items-center bg-[#ececec] p-6">
        <div className="ds-card max-w-md p-8 text-center">
          <h1 className="text-[24px] font-normal">Registration not found</h1>
          <p className="mt-2 text-[12px] leading-relaxed text-[var(--muted)]">
            This confirmation link is invalid or the event was removed.
          </p>
          <Link href="/dashboard">
            <Button variant="dark" className="mt-5">
              Back to workspace
            </Button>
          </Link>
        </div>
      </main>
    );

  return (
    <main className="record-bg grid min-h-screen place-items-center p-5">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-xl rounded-[24px] border border-[rgba(255,255,255,.7)] bg-[rgba(255,255,255,.85)] p-7 text-center shadow-[0_24px_60px_-30px_rgba(27,27,27,.4)] sm:p-10"
      >
        <motion.div
          initial={{ scale: 0.6, rotate: -14, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          transition={{ delay: 0.12, type: "spring", stiffness: 220, damping: 16 }}
          className="mx-auto grid size-20 place-items-center rounded-full bg-[var(--lime)] text-[#1b1b1b]"
        >
          <Check className="size-9" />
        </motion.div>
        <Badge tone="green" className="mt-5">
          Registration confirmed
        </Badge>
        <h1 className="mt-4 text-[32px] font-normal tracking-[-.02em]">
          You’re on the list, {registration.name.split(" ")[0]}.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[13px] leading-relaxed text-[var(--muted)]">
          Your seat at <b className="text-[#1b1b1b]">{event.name}</b> is saved.
          Keep this page or your Ticket ID below — it is your entry code.
        </p>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.45 }}
          className="my-7 grid overflow-hidden rounded-2xl border border-dashed border-[#c9c9c5] text-left sm:grid-cols-[1fr_140px]"
        >
          <div className="p-6">
            <Badge tone="purple">Admit one · Free</Badge>
            <h2 className="mt-4 text-[20px] font-normal">{event.name}</h2>
            <p className="mt-2 text-[11px] text-[var(--muted)]">
              {formatDate(event.date, {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </p>
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              {event.startTime}–{event.endTime} · {event.venue}
            </p>
            <div className="my-4 border-t border-dashed border-[#e2e2de]" />
            <p className="text-[12px] font-medium">{registration.name}</p>
            <p className="mt-1 text-[11px] text-[var(--muted)]">
              {ticket?.name}
            </p>
            <p className="mt-2 font-mono text-[10px]">{registration.id}</p>
          </div>
          <div className="grid place-items-center border-t border-dashed border-[#e2e2de] bg-[#f6f6f4] p-5 sm:border-l sm:border-t-0">
            {qr && (
              <img
                src={qr}
                alt="Ticket check-in QR code"
                className="size-24"
              />
            )}
          </div>
        </motion.div>
        <div className="space-y-2">
          <Button
            variant="dark"
            className="w-full"
            onClick={() => window.print()}
            icon={<Download className="size-4" />}
          >
            Print or save ticket
          </Button>
          <Link href={`/e/${event.slug}`}>
            <Button variant="secondary" className="w-full">
              Back to event page
            </Button>
          </Link>
        </div>
        <p className="mt-5 text-[10px] text-[var(--muted)]">
          Need to make a change? Email {event.contactEmail}
        </p>
      </motion.div>
    </main>
  );
}
