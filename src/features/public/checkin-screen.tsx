"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { motion } from "motion/react";
import { Check, Download, ShieldAlert } from "lucide-react";
import { usePlatform } from "@/lib/store";
import { Badge, Button } from "@/components/ui/primitives";
import { PublicFooter, PublicHeader } from "@/components/layout/public-shell";
import { formatDate } from "@/lib/utils";
import { apiUrl } from "@/lib/api-base";
import { cn } from "@/lib/utils";
import {
  dbEventToEventItem,
  dbRegistrationToRegistration,
  type DbEvent,
  type DbRegistration,
} from "@/lib/api-map";

/** S24 — Ticket & check-in (plan §10). The Seal is the signature moment. */
export function CheckinScreen({ id }: { id: string }) {
  const { state, apiMode } = usePlatform();
  const [qr, setQr] = useState("");
  const [checkedInOverride, setCheckedInOverride] = useState<boolean | null>(null);
  const [checkinError, setCheckinError] = useState("");
  const [marking, setMarking] = useState(false);
  const [fetched, setFetched] = useState<{
    registration: import("@/lib/types").Registration;
    event: import("@/lib/types").EventItem;
  } | null>(null);
  const localRegistration = state.registrations.find((r) => r.id === id);
  const localEvent = state.events.find((e) => e.id === localRegistration?.eventId);
  useEffect(() => {
    if (localRegistration && localEvent) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(apiUrl(`/api/registrations/${id}`), { credentials: "include" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { registration: DbRegistration; event: DbEvent };
        setFetched({ registration: dbRegistrationToRegistration(data.registration), event: dbEventToEventItem(data.event) });
      } catch { /* not-found state */ }
    })();
    return () => { cancelled = true; };
  }, [id, localRegistration, localEvent]);
  const registration = localRegistration || fetched?.registration;
  const checkedIn = checkedInOverride ?? Boolean(registration?.checkedInAt);
  async function markCheckedIn() {
    if (!registration || marking) return;
    if (!apiMode) { setCheckedInOverride(true); return; }
    setMarking(true); setCheckinError("");
    try {
      const res = await fetch(apiUrl(`/api/registrations/${registration.id}`), {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkedIn: true }),
      });
      if (!res.ok) throw new Error("check-in failed");
      setCheckedInOverride(true);
    } catch {
      setCheckinError("Could not record check-in on the server. Check your connection and try again.");
    } finally { setMarking(false); }
  }
  const event = localEvent || fetched?.event;
  const ticket = event?.tickets.find((t) => t.id === registration?.ticketId);

  useEffect(() => {
    if (registration)
      QRCode.toDataURL(
        `${window.location.origin}/checkin/${registration.id}`,
        { width: 240, margin: 1 },
      ).then(setQr);
  }, [registration]);

  if (!registration || !event) {
    return (
      <>
        <PublicHeader />
        <main className="grid min-h-[70dvh] place-items-center bg-[#ececec] p-6">
          <div className="ds-card max-w-md p-8 text-center">
            <ShieldAlert className="mx-auto size-7 text-[var(--danger)]" />
            <h1 className="mt-3 text-[22px] font-normal">
              This ticket is no longer available
            </h1>
            <p className="mt-2 text-[12px] leading-relaxed text-[var(--muted)]">
              We couldn’t generate the check-in code. Contact the organizer
              with your registration ID.
            </p>
            <Link href="/dashboard">
              <Button variant="dark" className="mt-5">
                Back to workspace
              </Button>
            </Link>
          </div>
        </main>
        <PublicFooter email="hello@gatherly.app" />
      </>
    );
  }

  return (
    <>
      <PublicHeader
        right={
          <Badge tone={checkedIn ? "green" : "amber"}>
            {checkedIn ? "Checked in" : "Show at door"}
          </Badge>
        }
      />
      <main className="record-bg min-h-[calc(100dvh-64px)] px-[6vw] py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-[640px]"
        >
          <div className="flex flex-col items-center text-center">
            <motion.span
              initial={{ scale: 0.6, rotate: -14, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              transition={{ delay: 0.15, type: "spring", stiffness: 220, damping: 16 }}
              className={cn(
                "grid size-20 place-items-center rounded-full text-white shadow-[0_18px_40px_-16px_rgba(63,125,120,.7)]",
                checkedIn ? "bg-[var(--lime)] text-[#1b1b1b]" : "bg-[var(--teal-dark)]",
              )}
            >
              <Check className="size-9" />
            </motion.span>
            <p className="mt-4 font-mono text-[9.5px] uppercase tracking-[.24em] text-[var(--muted)]">
              Ticket & check-in
            </p>
            <h1 className="mt-2 text-[28px] font-normal tracking-[-.02em]">
              {checkedIn ? "You’re in. Enjoy the gathering." : "Show this code at check-in"}
            </h1>
            <p className="mt-1.5 text-[12px] text-[var(--muted)]">
              {event.name} · {formatDate(event.date)}
            </p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 overflow-hidden rounded-[20px] border border-[rgba(255,255,255,.7)] bg-[rgba(255,255,255,.8)] shadow-[0_24px_60px_-30px_rgba(27,27,27,.4)]"
          >
            <div className="grid sm:grid-cols-[1fr_170px]">
              <div className="p-6">
                <Badge tone="purple">Admit one · Free</Badge>
                <h2 className="mt-3 text-[20px] font-normal tracking-[-.01em]">
                  {event.name}
                </h2>
                <p className="mt-1 text-[11px] text-[var(--muted)]">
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
                <div className="my-4 border-t border-dashed border-[#d8d8d3]" />
                <p className="text-[13px] font-medium">{registration.name}</p>
                <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                  {ticket?.name || "General admission"}
                </p>
                <p className="mt-2 font-mono text-[10px] text-[var(--muted)]">
                  {registration.id}
                </p>
              </div>
              <div className="grid place-items-center border-t border-dashed border-[#d8d8d3] bg-white/60 p-5 sm:border-l sm:border-t-0">
                {qr ? (
                  <motion.img
                    src={qr}
                    alt="Ticket check-in QR code"
                    className="size-28"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.55, duration: 0.4 }}
                  />
                ) : (
                  <span className="size-28 animate-pulse rounded-xl bg-[#ececec]" />
                )}
              </div>
            </div>
          </motion.div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button
              variant="dark"
              icon={<Download className="size-4" />}
              onClick={() => window.print()}
            >
              Print ticket
            </Button>
            <Button
              variant="lime"
              icon={<Check className="size-4" />}
              onClick={() => void markCheckedIn()}
              disabled={checkedIn || marking}
            >
              {checkedIn ? "Checked in" : "Mark checked in"}
            </Button>
            <Link href={`/e/${event.slug}`}>
              <Button variant="secondary">Back to event</Button>
            </Link>
          </div>
          {checkinError && (
            <p className="mt-3 text-center text-[11px] text-[var(--danger)]">{checkinError}</p>
          )}
          <p className="mt-4 text-center text-[10.5px] text-[var(--muted)]">
            Need a change? Email {event.contactEmail}
          </p>
        </motion.div>
      </main>
      <PublicFooter email={event.contactEmail} />
    </>
  );
}
