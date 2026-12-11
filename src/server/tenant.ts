import { prisma } from "@/server/prisma";
/** Every organizer read starts from an organization-scoped relation. */
export const eventInclude = {
  sections: { orderBy: { position: "asc" as const } },
  fields: { orderBy: { position: "asc" as const } },
  tickets: { orderBy: { position: "asc" as const } },
  registrations: { include: { answers: true }, orderBy: { createdAt: "desc" as const } },
};
export function ownedEvents(organizationId: string) { return prisma.event.findMany({ where: { organizationId }, include: eventInclude, orderBy: { createdAt: "desc" } }); }
export async function getOwnedEvent(organizationId: string, eventId: string) { return prisma.event.findFirst({ where: { id: eventId, organizationId } }); }
export function ownedParticipants(organizationId: string) { return prisma.registration.findMany({ where: { event: { organizationId } }, include: { event: { select: { id: true, name: true, organizationId: true } }, ticket: true, answers: true }, orderBy: { createdAt: "desc" } }); }
