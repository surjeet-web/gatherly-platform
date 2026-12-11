import type { EventItem, FieldType, FormField } from "./types";

export interface GeneratedField {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
  placeholder?: string;
  helpText?: string;
  width: "half" | "full";
  reason: string;
}

const base = (
  label: string,
  type: FieldType,
  extra: Partial<GeneratedField> & { reason: string },
): GeneratedField => ({
  key: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  label,
  type,
  required: false,
  options: [],
  width: type === "LONG" || type === "CHECKBOX" || type === "RADIO" || type === "FILE" ? "full" : "half",
  ...extra,
});

const RULES: {
  match: RegExp;
  fields: () => GeneratedField[];
}[] = [
  {
    match: /diet|food|vegan|vegetarian|allerg|meal|catering|lunch|dinner/i,
    fields: () => [
      base("Dietary requirements", "DROPDOWN", {
        options: ["None", "Vegetarian", "Vegan", "Gluten-free", "Halal", "Other — tell us below"],
        placeholder: "Select an option",
        helpText: "We’ll cater for this — anything serious, add a note below.",
        reason: "Mentioned food / dietary needs",
      }),
      base("Allergies or food notes", "LONG", {
        placeholder: "Anything the kitchen should know…",
        reason: "Mentioned food / dietary needs",
      }),
    ],
  },
  {
    match: /accessib|wheelchair|disabled|step-free|hearing|vision/i,
    fields: () => [
      base("Accessibility needs", "LONG", {
        placeholder: "Step-free access, seating, materials in large print…",
        helpText: "Tell us what would help you take part fully.",
        reason: "Mentioned accessibility",
      }),
    ],
  },
  {
    match: /session|workshop|talk|agenda|schedule|track|interest/i,
    fields: () => [
      base("Sessions you’re most excited for", "CHECKBOX", {
        options: ["Keynote", "Workshops", "Panels", "Networking", "Showcase"],
        reason: "Mentioned sessions / agenda",
      }),
      base("Experience level", "RADIO", {
        options: ["Just starting out", "Practitioner", "Expert"],
        reason: "Mentioned sessions / agenda",
      }),
    ],
  },
  {
    match: /company|job|work|employer|university|school|role|profession/i,
    fields: () => [
      base("Company or university", "SHORT", {
        placeholder: "Where do you work or study?",
        reason: "Mentioned work / study",
      }),
      base("Job title", "SHORT", { placeholder: "e.g. Product designer", reason: "Mentioned work / study" }),
    ],
  },
  {
    match: /guest|plus|partner|bring|invite|group|team of/i,
    fields: () => [
      base("Bringing guests?", "RADIO", {
        options: ["Just me", "Plus one", "A group (3+)"],
        reason: "Mentioned guests",
      }),
      base("Number of attendees", "NUMBER", { placeholder: "1", reason: "Mentioned guests" }),
    ],
  },
  {
    match: /shirt|tee|swag|size|hoodie/i,
    fields: () => [
      base("T-shirt size", "DROPDOWN", {
        options: ["XS", "S", "M", "L", "XL", "XXL", "No thanks"],
        reason: "Mentioned swag / sizes",
      }),
    ],
  },
  {
    match: /hear|refer|source|instagram|social|found you|discover/i,
    fields: () => [
      base("How did you hear about us?", "DROPDOWN", {
        options: ["A friend", "Instagram", "LinkedIn", "Newsletter", "Search", "Other"],
        reason: "Mentioned referral source",
      }),
    ],
  },
  {
    match: /phone|call|text me|sms|whatsapp/i,
    fields: () => [
      base("Phone number", "PHONE", {
        required: true,
        placeholder: "+1 415 555 0100",
        reason: "Mentioned phone contact",
      }),
    ],
  },
  {
    match: /country|city|travel|visa|international|arriving/i,
    fields: () => [
      base("City & country", "SHORT", { placeholder: "Where are you joining from?", reason: "Mentioned travel / location" }),
      base("Traveling from afar?", "RADIO", {
        options: ["Local", "Domestic travel", "International"],
        reason: "Mentioned travel / location",
      }),
    ],
  },
  {
    match: /invoice|billing|receipt|payment|expense/i,
    fields: () => [
      base("Invoice details needed?", "RADIO", {
        options: ["No", "Yes — email me an invoice"],
        reason: "Mentioned billing",
      }),
    ],
  },
  {
    match: /emergency|contact in case/i,
    fields: () => [
      base("Emergency contact", "SHORT", {
        placeholder: "Name + phone number",
        reason: "Mentioned emergency contact",
      }),
    ],
  },
  {
    match: /portfolio|website|linkedin|github|work sample/i,
    fields: () => [
      base("Portfolio or LinkedIn", "SHORT", {
        placeholder: "https://…",
        reason: "Mentioned portfolio / links",
      }),
    ],
  },
  {
    match: /age|adult|student|under 18|guardian/i,
    fields: () => [
      base("Age group", "DROPDOWN", {
        options: ["Under 18", "18–24", "25–34", "35–44", "45+"],
        reason: "Mentioned age / students",
      }),
    ],
  },
  {
    match: /why|motivation|goal|expect|learn|takeaway/i,
    fields: () => [
      base("What do you hope to get out of this?", "LONG", {
        placeholder: "One or two sentences is plenty…",
        reason: "Mentioned goals / expectations",
      }),
    ],
  },
];

const CORE: GeneratedField[] = [
  base("Full name", "SHORT", { required: true, placeholder: "Your full name", reason: "Always collected" }),
  base("Email address", "EMAIL", { required: true, placeholder: "you@example.com", reason: "Always collected" }),
];

export function generateFieldsFromPrompt(
  prompt: string,
  event?: Pick<EventItem, "name" | "category" | "description" | "tickets">,
): GeneratedField[] {
  const text = `${prompt} ${event?.category ?? ""} ${event?.description ?? ""}`;
  const out: GeneratedField[] = [...CORE];
  const push = (f: GeneratedField) => {
    if (!out.some((o) => o.label.toLowerCase() === f.label.toLowerCase())) out.push(f);
  };
  for (const rule of RULES) {
    if (rule.match.test(text)) rule.fields().forEach(push);
  }
  // Sensible defaults when the prompt says little.
  if (out.length === 2) {
    push(
      base("Phone number", "PHONE", {
        placeholder: "+1 415 555 0100",
        helpText: "Only used on the day if plans change.",
        reason: "Sensible default",
      }),
    );
    push(
      base("Company or university", "SHORT", {
        placeholder: "Where do you work or study?",
        reason: "Sensible default",
      }),
    );
  }
  if (event?.tickets && event.tickets.length > 1 && !out.some((f) => f.label.includes("ticket"))) {
    // Ticket choice itself is handled by the registration dialog — no field needed.
  }
  return out.slice(0, 12);
}

export function helpTextFor(field: Pick<FormField, "label" | "type">): string {
  const label = field.label.toLowerCase();
  if (label.includes("email")) return "We’ll send your confirmation and event updates here. No spam, ever.";
  if (label.includes("phone")) return "Only used on the day if plans change.";
  if (label.includes("diet") || label.includes("allerg")) return "We’ll cater for this — anything serious, add a note below.";
  if (label.includes("accessib")) return "Tell us what would help you take part fully.";
  if (label.includes("company") || label.includes("university")) return "Helps us introduce the right people to each other.";
  if (field.type === "LONG") return "A sentence or two is plenty — bullet points welcome.";
  if (field.type === "NUMBER") return "Just the number is fine.";
  if (field.type === "FILE") return "PDF, PNG or JPG up to 10MB.";
  if (field.type === "CHECKBOX" || field.type === "RADIO") return "Pick what fits — you can change your mind later.";
  if (field.type === "DROPDOWN") return "Choose the closest fit.";
  return "Helps us make the day better for everyone.";
}

const priority = (f: FormField) => {
  const label = f.label.toLowerCase();
  if (label.includes("full name") || label === "name") return 0;
  if (f.type === "EMAIL") return 1;
  if (f.type === "PHONE") return 2;
  if (label.includes("company") || label.includes("university") || label.includes("job")) return 3;
  if (f.type === "SHORT" || f.type === "NUMBER" || f.type === "DATE" || f.type === "DROPDOWN") return 4;
  if (f.type === "RADIO" || f.type === "CHECKBOX") return 5;
  return 6;
};

/** One-click cleanup: order essentials first, sensible widths, required basics. */
export function tidyFields(fields: FormField[]): FormField[] {
  return fields
    .map((f, i) => ({
      ...f,
      width:
        f.type === "LONG" || f.type === "CHECKBOX" || f.type === "RADIO" || f.type === "FILE"
          ? ("full" as const)
          : f.type === "SHORT" || f.type === "EMAIL" || f.type === "PHONE" || f.type === "NUMBER" || f.type === "DATE" || f.type === "DROPDOWN"
            ? ("half" as const)
            : f.width,
      required:
        f.required ||
        f.label.toLowerCase().includes("full name") ||
        f.label.toLowerCase() === "name" ||
        f.type === "EMAIL",
      _i: i,
    }))
    .sort((a, b) => priority(a) - priority(b) || a._i - b._i)
    .map(({ _i, ...f }, i) => ({ ...f, position: i }));
}

export interface TemplatePack {
  id: string;
  name: string;
  blurb: string;
  prompt: string;
}

export const TEMPLATE_PACKS: TemplatePack[] = [
  {
    id: "conference",
    name: "Conference",
    blurb: "Sessions, dietary and networking",
    prompt: "Conference with sessions and workshops, dietary requirements, accessibility needs, company and role, how did you hear about us",
  },
  {
    id: "workshop",
    name: "Hands-on workshop",
    blurb: "Level, what to bring, goals",
    prompt: "Hands-on workshop for beginners and practitioners: experience level, what do you hope to learn, accessibility, dietary, laptop questions",
  },
  {
    id: "meetup",
    name: "Casual meetup",
    blurb: "Light-touch, 60-second form",
    prompt: "Casual community meetup: bring a guest, phone number, how did you hear about us",
  },
  {
    id: "webinar",
    name: "Webinar",
    blurb: "Online audience & goals",
    prompt: "Online webinar: city and country, what do you hope to learn, how did you hear about us, company or university",
  },
  {
    id: "social",
    name: "Social / celebration",
    blurb: "Plus-ones, food, music",
    prompt: "Celebration with food and drinks: dietary requirements, allergies, bringing guests, phone number",
  },
];
