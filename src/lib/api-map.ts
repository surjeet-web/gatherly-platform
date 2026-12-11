import type {
  EventItem,
  FieldCondition,
  FormField,
  PageSection,
  Registration,
  TicketCategory,
} from "./types";

/** DB (Prisma) shapes — dates arrive as ISO strings over JSON. */
export interface DbSection {
  id: string;
  type: string;
  title: string;
  content: string;
  visible: boolean;
  position: number;
}
export interface DbField {
  id: string;
  label: string;
  type: string;
  required: boolean;
  options: string;
  minLength: number | null;
  maxLength: number | null;
  minNumber: number | null;
  maxNumber: number | null;
  position: number;
  placeholder?: string | null;
  helpText?: string | null;
  width?: string | null;
  conditions?: string | null;
}
export interface DbTicket {
  id: string;
  name: string;
  description: string | null;
  capacity: number;
  position: number;
}
export interface DbAnswer {
  fieldId: string | null;
  label: string;
  value: string;
}
export interface DbRegistration {
  id: string;
  publicId?: string;
  eventId: string;
  ticketId: string;
  name: string;
  email: string;
  phone: string | null;
  consent?: boolean;
  checkedInAt?: string | null;
  createdAt: string;
  answers?: DbAnswer[];
}
export interface DbEvent {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  mode: string;
  status: string;
  registrationOpen: boolean;
  registrationStart: string | null;
  registrationEnd: string | null;
  capacity: number;
  banner: string | null;
  logo: string | null;
  videoUrl: string | null;
  organizerName: string;
  contactEmail: string;
  theme: string | Record<string, unknown>;
  formSettings?: string | Record<string, unknown> | null;
  createdAt: string;
  sections?: DbSection[];
  fields?: DbField[];
  tickets?: DbTicket[];
  registrations?: DbRegistration[];
}

function parseTheme(theme: DbEvent["theme"]): EventItem["theme"] {
  let parsed: Record<string, unknown> = {};
  if (typeof theme === "string") {
    try {
      parsed = JSON.parse(theme || "{}") as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  } else if (theme && typeof theme === "object") {
    parsed = theme;
  }
  return {
    color: typeof parsed.color === "string" ? parsed.color : "#3f7d78",
    font: parsed.font === "modern" ? "modern" : "editorial",
    template: parsed.template === "minimal" ? "minimal" : "editorial",
  };
}

function parseOptions(options: string): string[] {
  try {
    const parsed = JSON.parse(options || "[]");
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function dbRegistrationToRegistration(
  row: DbRegistration,
): Registration {
  return {
    id: row.publicId || row.id,
    eventId: row.eventId,
    ticketId: row.ticketId,
    name: row.name,
    email: row.email,
    phone: row.phone || "",
    createdAt: row.createdAt,
    checkedInAt: row.checkedInAt ?? null,
    answers: (row.answers || []).map((a) => ({
      fieldId: a.fieldId || "",
      label: a.label,
      value: a.value,
    })),
  };
}

export function dbEventToEventItem(
  row: DbEvent,
  registrations: Registration[] = [],
): EventItem {
  const sections: PageSection[] = (row.sections || [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((s) => ({
      id: s.id,
      type: s.type as PageSection["type"],
      title: s.title,
      content: s.content,
      visible: s.visible,
      position: s.position,
    }));
  const fields: FormField[] = (row.fields || [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((f) => ({
      id: f.id,
      label: f.label,
      type: f.type as FormField["type"],
      required: f.required,
      options: parseOptions(f.options),
      minLength: f.minLength ?? undefined,
      maxLength: f.maxLength ?? undefined,
      minValue: f.minNumber ?? undefined,
      maxValue: f.maxNumber ?? undefined,
      position: f.position,
      placeholder: f.placeholder || undefined,
      helpText: f.helpText || undefined,
      width: f.width === "half" ? "half" : f.width === "full" ? "full" : undefined,
      conditions: (() => {
        try {
          const parsed = JSON.parse(f.conditions || "[]");
          return Array.isArray(parsed) ? (parsed as FieldCondition[]) : [];
        } catch {
          return [];
        }
      })(),
    }));
  const tickets: TicketCategory[] = (row.tickets || [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description || "",
      capacity: t.capacity,
      position: t.position,
    }));
  const banner = Number(row.banner);
  return {
    id: row.id,
    organizationId: row.organizationId,
    name: row.name,
    slug: row.slug,
    category: row.category,
    description: row.description,
    date: row.date.slice(0, 10),
    startTime: row.startTime,
    endTime: row.endTime,
    venue: row.venue,
    mode: row.mode === "ONLINE" ? "ONLINE" : "OFFLINE",
    status:
      row.status === "PUBLISHED" || row.status === "CANCELLED"
        ? row.status
        : "DRAFT",
    registrationOpen: row.registrationOpen,
    registrationStart: row.registrationStart
      ? row.registrationStart.slice(0, 10)
      : "",
    registrationEnd: row.registrationEnd
      ? row.registrationEnd.slice(0, 10)
      : "",
    capacity: row.capacity,
    banner: Number.isFinite(banner) ? banner : 0,
    logo: row.logo || "",
    contactEmail: row.contactEmail,
    organizerName: row.organizerName,
    videoUrl: row.videoUrl || undefined,
    theme: parseTheme(row.theme),
    formSettings: (() => {
      try {
        const parsed = typeof row.formSettings === "string" ? JSON.parse(row.formSettings || "{}") : row.formSettings || {};
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch { return {}; }
    })(),
    sections,
    fields,
    tickets,
    createdAt: row.createdAt,
  };
}

export function registrationsFromDbEvent(row: DbEvent): Registration[] {
  return (row.registrations || []).map(dbRegistrationToRegistration);
}

/** Scalar PATCH payload for /api/events/[id]. */
export function eventItemToPatch(event: Partial<EventItem>) {
  const patch: Record<string, unknown> = {};
  if (event.name !== undefined) patch.name = event.name;
  if (event.slug !== undefined) patch.slug = event.slug;
  if (event.description !== undefined) patch.description = event.description;
  if (event.category !== undefined) patch.category = event.category;
  if (event.date !== undefined) patch.date = event.date;
  if (event.startTime !== undefined) patch.startTime = event.startTime;
  if (event.endTime !== undefined) patch.endTime = event.endTime;
  if (event.venue !== undefined) patch.venue = event.venue;
  if (event.mode !== undefined) patch.mode = event.mode;
  if (event.status !== undefined) patch.status = event.status;
  if (event.registrationOpen !== undefined)
    patch.registrationOpen = event.registrationOpen;
  if (event.registrationStart !== undefined)
    patch.registrationStart = event.registrationStart || undefined;
  if (event.registrationEnd !== undefined)
    patch.registrationEnd = event.registrationEnd || undefined;
  if (event.capacity !== undefined) patch.capacity = event.capacity;
  if (event.organizerName !== undefined)
    patch.organizerName = event.organizerName;
  if (event.contactEmail !== undefined)
    patch.contactEmail = event.contactEmail;
  if (event.theme !== undefined) patch.theme = event.theme;
  if (event.banner !== undefined) patch.banner = String(event.banner);
  if (event.formSettings !== undefined) patch.formSettings = event.formSettings;
  return patch;
}

/** Full create payload for POST /api/events. */
export function eventItemToCreate(event: EventItem) {
  return {
    name: event.name,
    slug: event.slug,
    description: event.description,
    category: event.category,
    date: event.date,
    startTime: event.startTime,
    endTime: event.endTime,
    venue: event.venue,
    mode: event.mode,
    status: event.status,
    registrationOpen: event.registrationOpen,
    registrationStart: event.registrationStart || undefined,
    registrationEnd: event.registrationEnd || undefined,
    capacity: event.capacity,
    organizerName: event.organizerName,
    contactEmail: event.contactEmail,
    theme: event.theme,
  };
}
