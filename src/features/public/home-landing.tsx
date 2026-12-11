"use client";
import { useState } from "react";
import type { EventItem } from "@/lib/types";
import { MainLanding } from "@/components/features/main-landing";
import { RegistrationDialog } from "@/components/features/registration-dialog";
import {
  ContactSheet,
  ReportSheet,
  ShareSheet,
} from "@/components/features/share-report-sheets";

/** Home page (`/`): the main template, dynamically fed by the featured event. */
export function HomeLanding({
  event,
  registrationCount = 0,
  recentCount = 0,
  dailyCounts = [],
  recentRegistrations = [],
}: {
  event: EventItem;
  registrationCount?: number;
  recentCount?: number;
  dailyCounts?: { label: string; count: number }[];
  recentRegistrations?: { name: string; createdAt: string }[];
}) {
  const [registerOpen, setRegisterOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  return (
    <>
      <MainLanding
        event={event}
        registrationCount={registrationCount}
        recentCount={recentCount}
        dailyCounts={dailyCounts}
        recentRegistrations={recentRegistrations}
        onRegister={() => setRegisterOpen(true)}
        onShare={() => setShareOpen(true)}
        onReport={() => setReportOpen(true)}
      />
      <RegistrationDialog
        event={event}
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
      />
      <ShareSheet
        event={event}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />
      <ReportSheet
        event={event}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />
      <ContactSheet
        event={event}
        open={contactOpen}
        onClose={() => setContactOpen(false)}
      />
    </>
  );
}
