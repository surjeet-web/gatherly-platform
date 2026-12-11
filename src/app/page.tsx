import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HomeLanding } from "@/features/public/home-landing";
import { seedState } from "@/lib/seed";
import { dbEventToEventItem } from "@/lib/api-map";
import {
  fetchBackendFeatured,
  hasRemoteBackend,
} from "@/server/backend";

export const metadata: Metadata = {
  title: "Gatherly — Make something worth gathering for",
  description:
    "Beautiful event pages, effortless registration, and every participant detail — all in one calm, considered workspace.",
};

/**
 * Home page (`/`): the main Cosmic template, dynamically fed by the
 * featured published event — from the Vultr backend API when deployed
 * split (Cloudflare frontend), from Prisma locally, seed offline last.
 */
export default async function HomePage() {
  if (hasRemoteBackend()) {
    const remote = await fetchBackendFeatured();
    if (remote) {
      return (
        <HomeLanding
          event={dbEventToEventItem(remote.event)}
          registrationCount={remote.registrationCount}
          recentCount={remote.recentCount}
          dailyCounts={remote.dailyCounts}
          recentRegistrations={remote.recentRegistrations}
        />
      );
    }
  } else {
    try {
      const { prisma } = await import("@/server/prisma");
      const { eventInclude } = await import("@/server/tenant");
      const dbEvent =
        (await prisma.event.findFirst({
          where: { slug: "futureforward-2027", status: "PUBLISHED" },
          include: eventInclude,
        })) ??
        (await prisma.event.findFirst({
          where: { status: "PUBLISHED" },
          include: eventInclude,
          orderBy: { date: "asc" },
        }));

      if (dbEvent) {
        const regs = dbEvent.registrations;
        const weekAgo = Date.now() - 7 * 86400000;
        const dailyCounts = Array.from({ length: 14 }, (_, i) => {
          const day = new Date(Date.now() - (13 - i) * 86400000);
          const key = day.toISOString().slice(0, 10);
          return {
            label: day.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            }),
            count: regs.filter(
              (r) => r.createdAt.toISOString().slice(0, 10) === key,
            ).length,
          };
        });
        const recentRegistrations = [...regs]
          .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
          .slice(0, 5)
          .map((r) => ({ name: r.name, createdAt: r.createdAt.toISOString() }));
        const { registrations: _private, ...rest } = dbEvent;
        void _private;
        return (
          <HomeLanding
            event={dbEventToEventItem(
              JSON.parse(JSON.stringify(rest)) as never,
            )}
            registrationCount={regs.length}
            recentCount={
              regs.filter((r) => +new Date(r.createdAt) >= weekAgo).length
            }
            dailyCounts={dailyCounts}
            recentRegistrations={recentRegistrations}
          />
        );
      }
    } catch {
      /* fall through to seed */
    }
  }

  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") notFound();
  const seedEvent =
    seedState.events.find((e) => e.slug === "futureforward-2027") ||
    seedState.events[0];
  const seedRegs = seedState.registrations.filter(
    (r) => r.eventId === seedEvent.id,
  );
  const weekAgo = Date.now() - 7 * 86400000;
  return (
    <HomeLanding
      event={seedEvent}
      registrationCount={seedRegs.length}
      recentCount={seedRegs.filter((r) => +new Date(r.createdAt) >= weekAgo).length}
      dailyCounts={Array.from({ length: 14 }, (_, i) => {
        const day = new Date(Date.now() - (13 - i) * 86400000);
        const key = day.toISOString().slice(0, 10);
        return {
          label: day.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          count: seedRegs.filter((r) => r.createdAt.slice(0, 10) === key).length,
        };
      })}
      recentRegistrations={seedRegs.slice(0, 5).map((r) => ({
        name: r.name,
        createdAt: r.createdAt,
      }))}
    />
  );
}
