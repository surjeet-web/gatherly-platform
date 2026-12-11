export type EventStatus = "DRAFT" | "PUBLISHED" | "CANCELLED";
export type FieldType = "SHORT" | "LONG" | "EMAIL" | "PHONE" | "NUMBER" | "DROPDOWN" | "RADIO" | "CHECKBOX" | "DATE" | "FILE";
export type SectionType =
  | "about"
  | "schedule"
  | "speakers"
  | "sponsors"
  | "venue"
  | "faq"
  | "contact"
  | "hero"
  | "engine"
  | "bento"
  | "features"
  | "showcase"
  | "stack"
  | "rituals"
  | "sky"
  | "steps"
  | "cta"
  | "ask"
  | "main";
export const TEMPLATE_SECTION_TYPES: SectionType[] = [
  "hero", "engine", "bento", "features", "showcase", "stack", "rituals", "sky", "steps", "cta", "ask",
];
export function isTemplateSection(type: string) {
  return TEMPLATE_SECTION_TYPES.includes(type as SectionType);
}
export interface TemplateContent {
  kicker?: string;
  heading: string;
  accent?: string;
  sub?: string;
  body?: string;
  ctaPrimary?: string;
  ctaPrimaryHref?: string;
  ctaSecondary?: string;
  ctaSecondaryHref?: string;
  image?: string;
  note?: string;
  stats?: { value: string; label: string }[];
  items?: { title: string; body: string; tag?: string; num?: string }[];
}
export function parseTemplateContent(content: string): TemplateContent {
  try {
    const parsed = JSON.parse(content) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      if (Object.prototype.hasOwnProperty.call(parsed, "heading")) return parsed as TemplateContent;
      return { heading: "", ...(parsed as Omit<TemplateContent, "heading">) };
    }
  } catch { /* plain text */ }
  return { heading: "", body: content };
}
export function stringifyTemplateContent(content: TemplateContent): string {
  return JSON.stringify(content);
}
export interface Organization { id: string; name: string; email: string; phone: string; description: string; logo?: string; active: boolean; }
export interface User { id: string; name: string; email: string; role: "ORGANIZER" | "ADMIN"; organizationId?: string; }
export interface PageSection { id: string; type: SectionType; title: string; content: string; visible: boolean; position: number; }
export interface FieldCondition { field: string; operator: "Equals" | "Does not equal" | "Is empty"; value: string; }
export interface FormField { id: string; label: string; type: FieldType; required: boolean; options: string[]; minLength?: number; maxLength?: number; minValue?: number; maxValue?: number; position: number; placeholder?: string; helpText?: string; width?: "half" | "full"; conditions?: FieldCondition[]; }
export interface TicketCategory { id: string; name: string; description: string; capacity: number; position: number; }
export interface EventTheme { color: string; font: "editorial" | "modern"; template: "editorial" | "minimal"; }
export interface FormSettings { title?: string; intro?: string; submitLabel?: string; }
export interface EventItem { id: string; organizationId: string; name: string; slug: string; category: string; description: string; date: string; startTime: string; endTime: string; venue: string; mode: "OFFLINE" | "ONLINE"; status: EventStatus; registrationOpen: boolean; registrationStart: string; registrationEnd: string; capacity: number; banner: number; logo: string; contactEmail: string; organizerName: string; videoUrl?: string; theme: EventTheme; sections: PageSection[]; fields: FormField[]; tickets: TicketCategory[]; createdAt: string; formSettings?: FormSettings; }
export interface Answer { fieldId: string; label: string; value: string; }
export interface Registration { id: string; eventId: string; ticketId: string; name: string; email: string; phone: string; createdAt: string; checkedInAt?: string | null; answers: Answer[]; }
export interface Notification { id: string; title: string; body: string; time: string; read: boolean; }
export interface Report { id: string; eventId: string; reason: string; details: string; status: "OPEN" | "REVIEWED"; createdAt: string; }
export interface PlatformState { organization: Organization; user: User; events: EventItem[]; registrations: Registration[]; notifications: Notification[]; organizations: Organization[]; reports: Report[]; authenticated: boolean; }
