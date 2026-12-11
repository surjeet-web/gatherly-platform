import type { EventItem, PlatformState, Registration } from "./types";
import { buildTemplateSections } from "./landing-ai";
const sections: EventItem["sections"] = [
  { id: "sec_about", type: "about", title: "About the gathering", content: "FutureForward brings together designers, founders, and technologists who believe technology should feel more human. Expect candid conversations, practical workshops, and the kind of connections that outlast the event.", visible: true, position: 0 },
  { id: "sec_schedule", type: "schedule", title: "A day, thoughtfully composed", content: JSON.stringify({ body: "Every moment is designed to spark something useful — from the first coffee to the closing circle.", items: [
    { tag: "09:00 AM", title: "Doors, coffee & connection", body: "Maya Linwood · The Midway" },
    { tag: "10:00 AM", title: "Opening keynote: what comes next", body: "Jonas Williams · Main Hall" },
    { tag: "11:30 AM", title: "Conversations in parallel", body: "Priya Raman · Workshop Rooms" },
    { tag: "02:00 PM", title: "Workshops & working sessions", body: "Theo Martin · Studio Spaces" },
    { tag: "04:30 PM", title: "Closing circle", body: "Lumina Collective · Main Hall" },
  ] }), visible: true, position: 1 },
  { id: "sec_speakers", type: "speakers", title: "Meet the minds", content: "Four perspectives. One shared curiosity.", visible: true, position: 2 },
  { id: "sec_sponsors", type: "sponsors", title: "Backed by good company", content: "Thanks to the partners making this gathering possible.", visible: true, position: 3 },
  { id: "sec_venue", type: "venue", title: "Find your way here", content: "The Midway is a creative campus in the heart of San Francisco, with step-free access, natural light, and plenty of room to connect.", visible: true, position: 4 },
  { id: "sec_faq", type: "faq", title: "A few useful answers", content: "Everything you need to know before you arrive.", visible: true, position: 5 },
  { id: "sec_contact", type: "contact", title: "Still curious?", content: "Our team is happy to help with accessibility, group bookings, or anything else.", visible: true, position: 6 }
];
const event: EventItem = {
  id: "evt_future", organizationId: "org_lumina", name: "FutureForward 2027", slug: "futureforward-2027", category: "Technology",
  description: "A one-day convergence of designers, founders, and technologists shaping what comes next.",
  date: "2027-03-18", startTime: "09:00", endTime: "18:00", venue: "The Midway, San Francisco", mode: "OFFLINE", status: "PUBLISHED", registrationOpen: true,
  registrationStart: "2026-11-01", registrationEnd: "2027-03-17", capacity: 800, banner: 0, logo: "FF", contactEmail: "events@luminacollective.com", organizerName: "Lumina Collective",
  theme: { color: "#3f7d78", font: "editorial", template: "editorial" },
  sections: [
    ...buildTemplateSections(
      {
        id: "evt_future",
        name: "FutureForward 2027",
        category: "Technology",
        description: "A one-day convergence of designers, founders, and technologists shaping what comes next.",
        date: "2027-03-18",
        venue: "The Midway, San Francisco",
        organizerName: "Lumina Collective",
        tickets: [],
      },
      "",
      "cosmic",
    ),
    ...sections.map((sec, i) => ({ ...sec, position: 6 + i })),
  ],
  fields: [
    { id: "fld_name", label: "Full name", type: "SHORT", required: true, options: [], position: 0 },
    { id: "fld_email", label: "Email address", type: "EMAIL", required: true, options: [], position: 1 },
    { id: "fld_phone", label: "Phone number", type: "PHONE", required: true, options: [], position: 2 },
    { id: "fld_org", label: "Company or university", type: "SHORT", required: false, options: [], position: 3 },
    { id: "fld_role", label: "What best describes you?", type: "DROPDOWN", required: true, options: ["Designer", "Founder", "Developer", "Student", "Other"], position: 4 },
    { id: "fld_interest", label: "What would you like to explore?", type: "CHECKBOX", required: false, options: ["AI & product", "Design craft", "Climate tech", "Leadership"], position: 5 }
  ],
  tickets: [
    { id: "tkt_general", name: "General admission", description: "Full-day access to every talk and community space.", capacity: 600, position: 0 },
    { id: "tkt_student", name: "Student pass", description: "For currently enrolled students. Valid ID required at check-in.", capacity: 150, position: 1 },
    { id: "tkt_creator", name: "Creator circle", description: "An intimate dinner with speakers and fellow creators.", capacity: 50, position: 2 }
  ], createdAt: "2026-10-01T10:00:00Z"
};
const events: EventItem[] = [event, {
  id: "evt_design", organizationId: "org_lumina", name: "The Design Assembly", slug: "the-design-assembly", category: "Design", description: "An intimate evening of candid stories, creative exchange, and beautiful disagreements.", date: "2027-04-24", startTime: "17:30", endTime: "21:00", venue: "Studio 44, Oakland", mode: "OFFLINE", status: "DRAFT", registrationOpen: false, registrationStart: "2027-01-01", registrationEnd: "2027-04-23", capacity: 180, banner: 1, logo: "DA", contactEmail: "studio@luminacollective.com", organizerName: "Lumina Collective", theme: { color: "#287b59", font: "modern", template: "minimal" }, sections: sections.slice(0, 3), fields: event.fields.slice(0, 3), tickets: [{ id: "tkt_design", name: "General admission", description: "Entry to the full evening program.", capacity: 180, position: 0 }], createdAt: "2026-11-12T10:00:00Z"
}, {
  id: "evt_summit", organizationId: "org_lumina", name: "Builders Summit 2026", slug: "builders-summit-2026", category: "Business", description: "A practical summit for people turning ambitious ideas into resilient companies.", date: "2026-09-12", startTime: "09:00", endTime: "17:00", venue: "Pier 48, San Francisco", mode: "OFFLINE", status: "PUBLISHED", registrationOpen: false, registrationStart: "2026-06-01", registrationEnd: "2026-09-11", capacity: 450, banner: 2, logo: "BS", contactEmail: "events@luminacollective.com", organizerName: "Lumina Collective", theme: { color: "#9a6718", font: "modern", template: "editorial" }, sections: sections.slice(0, 2), fields: event.fields.slice(0, 3), tickets: [{ id: "tkt_summit", name: "General admission", description: "Full summit access.", capacity: 450, position: 0 }], createdAt: "2026-05-01T10:00:00Z"
}];
const people = [
  ["Maya Chen", "maya.chen@example.com", "tkt_general", "2026-12-08T14:22:00Z"],
  ["Jonas Williams", "jonas.w@example.com", "tkt_student", "2026-12-08T11:05:00Z"],
  ["Priya Raman", "priya@example.com", "tkt_general", "2026-12-07T17:40:00Z"],
  ["Theo Martin", "theo.m@example.com", "tkt_creator", "2026-12-07T10:16:00Z"],
  ["Sofia Alvarez", "sofia@example.com", "tkt_general", "2026-12-06T15:32:00Z"],
  ["Noah Kim", "noah.kim@example.com", "tkt_student", "2026-12-06T09:48:00Z"]
] as const;
const registrations: Registration[] = people.map(([name, email, ticketId, createdAt], i) => ({ id: `REG-FF27-${1042 - i}`, eventId: "evt_future", ticketId, name, email, phone: `+1 415 555 01${82 + i}`, createdAt, answers: [{ fieldId: "fld_org", label: "Company or university", value: ["Northstar Labs", "CCA", "Form & Field", "Independent", "Brightside", "UC Berkeley"][i] }, { fieldId: "fld_role", label: "What best describes you?", value: ticketId === "tkt_student" ? "Student" : i % 2 ? "Designer" : "Founder" }] }));
export const seedState: PlatformState = {
  organization: { id: "org_lumina", name: "Lumina Collective", email: "hello@luminacollective.com", phone: "+1 415 555 0128", description: "We create spaces for curious minds, bold ideas, and meaningful connection.", active: true },
  user: { id: "usr_avery", name: "Avery Morgan", email: "hello@luminacollective.com", role: "ORGANIZER", organizationId: "org_lumina" },
  events, registrations,
  notifications: [
    { id: "ntf_1", title: "Maya Chen just registered", body: "General admission · FutureForward 2027", time: "12 min ago", read: false },
    { id: "ntf_2", title: "Your event is live", body: "FutureForward 2027 is accepting registrations.", time: "2 hours ago", read: false },
    { id: "ntf_3", title: "Weekly snapshot is ready", body: "You welcomed 42 new participants this week.", time: "Yesterday", read: true }
  ],
  organizations: [
    { id: "org_lumina", name: "Lumina Collective", email: "hello@luminacollective.com", phone: "+1 415 555 0128", description: "Creative community", active: true },
    { id: "org_north", name: "Northstar Labs", email: "team@northstarlabs.com", phone: "+1 415 555 0199", description: "Technology studio", active: true },
    { id: "org_common", name: "Common Ground", email: "hello@commonground.org", phone: "+1 510 555 0122", description: "Community organization", active: false }
  ],
  reports: [{ id: "rpt_1", eventId: "evt_future", reason: "Misleading event information", details: "A participant requested a review of the venue details.", status: "OPEN", createdAt: "2026-12-09T08:00:00Z" }],
  authenticated: false
};
