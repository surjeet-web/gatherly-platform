import { notFound } from "next/navigation";
import { PublicEventScreen } from "@/features/public/public-event-screen";
import { seedState } from "@/lib/seed";
import { dbEventToEventItem } from "@/lib/api-map";
import {
  fetchBackendEvent,
  hasRemoteBackend,
} from "@/server/backend";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (hasRemoteBackend()) {
    const remote = await fetchBackendEvent(slug);
    if (remote) return { title: remote.event.name };
  } else {
    try {
      const { prisma } = await import("@/server/prisma");
      const dbEvent = await prisma.event.findUnique({
        where: { slug },
        select: { name: true },
      });
      if (dbEvent) return { title: dbEvent.name };
    } catch {
      /* fall through to seed */
    }
  }
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") notFound();
  const event = seedState.events.find((e) => e.slug === slug);
  return { title: event?.name || "Event" };
}

export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (hasRemoteBackend()) {
    const remote = await fetchBackendEvent(slug);
    if (remote) {
      return (
        <PublicEventScreen
          event={dbEventToEventItem(remote.event)}
          registrationCount={remote.registrationCount}
          recentCount={remote.recentCount}
          dailyCounts={remote.dailyCounts}
          recentRegistrations={remote.recentRegistrations}
        />
      );
    }
    notFound();
  }

  try {
    const { prisma } = await import("@/server/prisma");
    const { eventInclude } = await import("@/server/tenant");
    const dbEvent = await prisma.event.findFirst({
      where: { slug, status: "PUBLISHED" },
      include: eventInclude,
    });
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
        <PublicEventScreen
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

  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") notFound();
  const event = seedState.events.find((e) => e.slug === slug);
  if (!event) notFound();
  return <PublicEventScreen event={event} />;
}
