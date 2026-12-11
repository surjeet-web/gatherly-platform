"use client";
import { useState } from "react";
import { Check, Copy, Flag, Mail, Send, Share2 } from "lucide-react";
import type { EventItem } from "@/lib/types";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button, Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/feedback";
import { apiUrl } from "@/lib/api-base";

/** SH10 — Share event sheet (plan: copy link, native share). */
export function ShareSheet({
  event,
  open,
  onClose,
}: {
  event: EventItem;
  open: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/e/${event.slug}`
      : `/e/${event.slug}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Event link copied");
    } catch {
      toast("Select and copy the link manually", "error");
    }
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Share this event"
      description="Copy the public link or open the sharing options."
      footer={
        <Button
          variant="dark"
          icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          onClick={copy}
        >
          {copied ? "Copied" : "Copy link"}
        </Button>
      }
    >
      <div className="rounded-2xl bg-[#fafaf8] p-4">
        <p className="text-[13px] font-medium">{event.name}</p>
        <p className="mt-0.5 truncate text-[11.5px] text-[var(--muted)]">{url}</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          className="ds-btn-light !justify-center py-3"
          onClick={async () => {
            if (navigator.share) {
              try {
                await navigator.share({ title: event.name, url });
                toast("Thanks for sharing");
              } catch {
                /* dismissed */
              }
            } else {
              copy();
            }
          }}
        >
          <Share2 className="size-4" /> Share…
        </button>
        <a
          href={`mailto:?subject=${encodeURIComponent(event.name)}&body=${encodeURIComponent(url)}`}
          className="ds-btn-light !justify-center py-3"
        >
          <Mail className="size-4" /> Email
        </a>
      </div>
    </BottomSheet>
  );
}

/** SH11 — Report event sheet (plan F-05). */
export function ReportSheet({
  event,
  open,
  onClose,
}: {
  event: EventItem;
  open: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Report this event"
      description="Tell us what is wrong so the platform team can review it."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="dark"
            icon={<Flag className="size-4" />}
            disabled={!reason}
            onClick={async () => {
              try {
                const res = await fetch(apiUrl("/api/reports"), {
                  method: "POST",
                  credentials: "include",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ eventId: event.id, reason, details }),
                });
                if (!res.ok) throw new Error("failed");
                toast("Report sent for review");
                onClose();
                setReason("");
                setDetails("");
              } catch {
                toast("Could not send the report. Please try again.", "error");
              }
            }}
          >
            Send report
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Reason" required>
          <Select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full"
          >
            <option value="">Choose a reason</option>
            <option>Misleading event information</option>
            <option>Spam or duplicate</option>
            <option>Inappropriate content</option>
            <option>Suspected scam</option>
            <option>Other</option>
          </Select>
        </Field>
        <Field label="Details" hint="What should the moderation team look at?">
          <Textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={`Anything about ${event.name} we should check…`}
          />
        </Field>
      </div>
    </BottomSheet>
  );
}


/** SH12 — Contact organizer sheet (plan §10). */
export function ContactSheet({
  event,
  open,
  onClose,
}: {
  event: EventItem;
  open: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Contact the organizer"
      description={`Ask ${event.organizerName} a question about ${event.name}.`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="dark"
            icon={<Send className="size-4" />}
            disabled={!name || !email || message.trim().length < 3 || sending}
            onClick={async () => {
              setSending(true);
              try {
                const res = await fetch(apiUrl("/api/contact"), {
                  method: "POST",
                  credentials: "include",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ eventId: event.id, name, email, message }),
                });
                if (!res.ok) throw new Error("failed");
                toast("Message sent to the organizer");
                onClose();
                setName("");
                setEmail("");
                setMessage("");
              } catch {
                toast(`Could not send right now — email ${event.contactEmail} directly.`, "error");
              } finally {
                setSending(false);
              }
            }}
          >
            Send message
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Your name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" />
        </Field>
        <Field label="Your email" required>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </Field>
        <Field label="Message" required>
          <Textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Accessibility, group bookings, or anything else…" />
        </Field>
        <p className="text-[11px] text-[var(--muted)]">
          Prefer email?{" "}
          <a className="font-medium text-[var(--teal-dark)] underline" href={`mailto:${event.contactEmail}`}>
            {event.contactEmail}
          </a>
        </p>
      </div>
    </BottomSheet>
  );
}
