import { PrismaClient } from "@prisma/client";
import { buildTemplateSections } from "../src/lib/landing-ai";
import { hash } from "@node-rs/argon2";

const prisma = new PrismaClient();

const SECTIONS = [
  { type: "about", title: "About the gathering", content: "FutureForward brings together designers, founders, and technologists who believe technology should feel more human. Expect candid conversations, practical workshops, and the kind of connections that outlast the event.", position: 0 },
  { type: "schedule", title: "A day, thoughtfully composed", content: JSON.stringify({ body: "Every moment is designed to spark something useful — from the first coffee to the closing circle.", items: [
    { tag: "09:00 AM", title: "Doors, coffee & connection", body: "Maya Linwood · The Midway" },
    { tag: "10:00 AM", title: "Opening keynote: what comes next", body: "Jonas Williams · Main Hall" },
    { tag: "11:30 AM", title: "Conversations in parallel", body: "Priya Raman · Workshop Rooms" },
    { tag: "02:00 PM", title: "Workshops & working sessions", body: "Theo Martin · Studio Spaces" },
    { tag: "04:30 PM", title: "Closing circle", body: "Lumina Collective · Main Hall" },
  ] }), position: 1 },
  { type: "speakers", title: "Meet the minds", content: "Four perspectives. One shared curiosity.", position: 2 },
  { type: "sponsors", title: "Backed by good company", content: "Thanks to the partners making this gathering possible.", position: 3 },
  { type: "venue", title: "Find your way here", content: "The Midway is a creative campus in the heart of San Francisco, with step-free access, natural light, and plenty of room to connect.", position: 4 },
  { type: "faq", title: "A few useful answers", content: "Everything you need to know before you arrive.", position: 5 },
  { type: "contact", title: "Still curious?", content: "Our team is happy to help with accessibility, group bookings, or anything else.", position: 6 },
];

const FIELDS = [
  { label: "Full name", type: "SHORT", required: true, options: "[]", position: 0 },
  { label: "Email address", type: "EMAIL", required: true, options: "[]", position: 1 },
  { label: "Phone number", type: "PHONE", required: true, options: "[]", position: 2 },
  { label: "Company or university", type: "SHORT", required: false, options: "[]", position: 3 },
  { label: "What best describes you?", type: "DROPDOWN", required: true, options: JSON.stringify(["Designer", "Founder", "Developer", "Student", "Other"]), position: 4 },
  { label: "What would you like to explore?", type: "CHECKBOX", required: false, options: JSON.stringify(["AI & product", "Design craft", "Climate tech", "Leadership"]), position: 5 },
];

async function main() {
  const development = process.env.NODE_ENV !== "production";
  const organizerPasswordPlain =
    process.env.SEED_ORGANIZER_PASSWORD || (development ? "Gatherly2027!" : "");
  const adminPasswordPlain = process.env.SEED_ADMIN_PASSWORD || "";
  const password = organizerPasswordPlain
    ? await hash(organizerPasswordPlain, { memoryCost: 19_456, timeCost: 2 })
    : null;
  const adminPassword = adminPasswordPlain
    ? await hash(adminPasswordPlain, { memoryCost: 19_456, timeCost: 2 })
    : null;

  const organization = await prisma.organization.upsert({
    where: { email: "hello@luminacollective.com" },
    update: {},
    create: {
      name: "Lumina Collective",
      email: "hello@luminacollective.com",
      phone: "+1 415 555 0128",
      description: "We create spaces for curious minds, bold ideas, and meaningful connection.",
    },
  });

  if (password) {
    await prisma.user.upsert({
      where: { email: "hello@luminacollective.com" },
      update: {},
      create: { organizationId: organization.id, name: "Avery Morgan", email: "hello@luminacollective.com", passwordHash: password },
    });
  } else {
    console.warn("Skipping demo organizer: set SEED_ORGANIZER_PASSWORD to create it.");
  }
  if (adminPassword) {
    await prisma.user.upsert({
      where: { email: "admin@gatherly.app" },
      update: {},
      create: { name: "Platform Admin", email: "admin@gatherly.app", passwordHash: adminPassword, role: "ADMIN", organizationId: organization.id },
    });
  } else {
    console.warn("Skipping demo admin: set SEED_ADMIN_PASSWORD to create it.");
  }

  for (const extra of [
    { name: "Northstar Labs", email: "team@northstarlabs.com", phone: "+1 415 555 0199", description: "Technology studio" },
    { name: "Common Ground", email: "hello@commonground.org", phone: "+1 510 555 0122", description: "Community organization" },
  ]) {
    await prisma.organization.upsert({ where: { email: extra.email }, update: {}, create: extra });
  }

  const demoEvents = [
    {
      slug: "futureforward-2027",
      name: "FutureForward 2027",
      description: "A one-day convergence of designers, founders, and technologists shaping what comes next.",
      category: "Technology",
      date: new Date("2027-03-18T09:00:00Z"),
      startTime: "09:00", endTime: "18:00",
      venue: "The Midway, San Francisco", mode: "OFFLINE",
      status: "PUBLISHED", registrationOpen: true,
      registrationStart: new Date("2026-11-01T00:00:00Z"),
      registrationEnd: new Date("2027-03-17T00:00:00Z"),
      capacity: 800, banner: "0", logo: "FF",
      organizerName: "Lumina Collective", contactEmail: "events@luminacollective.com",
      theme: JSON.stringify({ color: "#3f7d78", font: "editorial", template: "editorial" }),
      sections: SECTIONS,
      fields: FIELDS,
      tickets: [
        { name: "General admission", description: "Full-day access to every talk and community space.", capacity: 600, position: 0 },
        { name: "Student pass", description: "For currently enrolled students. Valid ID required at check-in.", capacity: 150, position: 1 },
        { name: "Creator circle", description: "An intimate dinner with speakers and fellow creators.", capacity: 50, position: 2 },
      ],
    },
    {
      slug: "the-design-assembly",
      name: "The Design Assembly",
      description: "An intimate evening of candid stories, creative exchange, and beautiful disagreements.",
      category: "Design",
      date: new Date("2027-04-24T17:30:00Z"),
      startTime: "17:30", endTime: "21:00",
      venue: "Studio 44, Oakland", mode: "OFFLINE",
      status: "DRAFT", registrationOpen: false,
      registrationStart: new Date("2027-01-01T00:00:00Z"),
      registrationEnd: new Date("2027-04-23T00:00:00Z"),
      capacity: 180, banner: "1", logo: "DA",
      organizerName: "Lumina Collective", contactEmail: "studio@luminacollective.com",
      theme: JSON.stringify({ color: "#287b59", font: "modern", template: "minimal" }),
      sections: SECTIONS.slice(0, 3),
      fields: FIELDS.slice(0, 3),
      tickets: [{ name: "General admission", description: "Entry to the full evening program.", capacity: 180, position: 0 }],
    },
    {
      slug: "builders-summit-2026",
      name: "Builders Summit 2026",
      description: "A practical summit for people turning ambitious ideas into resilient companies.",
      category: "Business",
      date: new Date("2026-09-12T09:00:00Z"),
      startTime: "09:00", endTime: "17:00",
      venue: "Pier 48, San Francisco", mode: "OFFLINE",
      status: "PUBLISHED", registrationOpen: false,
      registrationStart: new Date("2026-06-01T00:00:00Z"),
      registrationEnd: new Date("2026-09-11T00:00:00Z"),
      capacity: 450, banner: "2", logo: "BS",
      organizerName: "Lumina Collective", contactEmail: "events@luminacollective.com",
      theme: JSON.stringify({ color: "#916012", font: "modern", template: "editorial" }),
      sections: SECTIONS.slice(0, 2),
      fields: FIELDS.slice(0, 3),
      tickets: [{ name: "General admission", description: "Full summit access.", capacity: 450, position: 0 }],
    },
  ];

  for (const demo of demoEvents) {
    const { sections: classicSections, fields, tickets, ...eventData } = demo;
    const templateSections =
      demo.slug === "futureforward-2027"
        ? buildTemplateSections(
            {
              id: "seed",
              name: demo.name,
              category: demo.category,
              description: demo.description,
              date: "2027-03-18",
              venue: demo.venue,
              organizerName: demo.organizerName,
              tickets: demo.tickets.map((t) => ({ id: t.name, name: t.name, description: t.description, capacity: t.capacity, position: t.position })),
            },
            "",
            "cosmic",
          ).map((sec, i) => ({ ...sec, position: i }))
        : [];
    const sections = [
      ...templateSections,
      ...classicSections.map((sec, i) => ({ ...sec, position: templateSections.length + i })),
    ];
    const existingEvent = await prisma.event.findUnique({ where: { slug: demo.slug } });
    if (existingEvent) {
      console.log(`Skipping existing event ${demo.slug} (seed never deletes live data).`);
      continue;
    }
    const event = await prisma.event.create({
      data: {
        ...eventData,
        organizationId: organization.id,
        createdAt: new Date("2026-10-01T10:00:00Z"),
        sections: { create: sections },
        fields: { create: fields },
        tickets: { create: tickets },
      },
      include: { tickets: true, fields: true },
    });

    if (demo.slug === "futureforward-2027") {
      const people: [string, string, string, string][] = [
        ["Maya Chen", "maya.chen@example.com", "tkt_general", "2026-12-08T14:22:00Z"],
        ["Jonas Williams", "jonas.w@example.com", "tkt_student", "2026-12-08T11:05:00Z"],
        ["Priya Raman", "priya@example.com", "tkt_general", "2026-12-07T17:40:00Z"],
        ["Theo Martin", "theo.m@example.com", "tkt_creator", "2026-12-07T10:16:00Z"],
        ["Sofia Alvarez", "sofia@example.com", "tkt_general", "2026-12-06T15:32:00Z"],
        ["Noah Kim", "noah.kim@example.com", "tkt_student", "2026-12-06T09:48:00Z"],
      ];
      const companies = ["Northstar Labs", "CCA", "Form & Field", "Independent", "Brightside", "UC Berkeley"];
      const ticketByName = new Map(event.tickets.map((t) => [t.name, t.id]));
      const ticketFor = (key: string) =>
        key === "tkt_student"
          ? ticketByName.get("Student pass")!
          : key === "tkt_creator"
            ? ticketByName.get("Creator circle")!
            : ticketByName.get("General admission")!;
      const orgField = event.fields.find((f) => f.label === "Company or university")!;
      const roleField = event.fields.find((f) => f.label === "What best describes you?")!;
      for (const [i, [name, email, ticketKey, createdAt]] of people.entries()) {
        await prisma.registration.create({
          data: {
            publicId: `REG-FF27-${1042 - i}`,
            eventId: event.id,
            ticketId: ticketFor(ticketKey),
            name,
            email,
            phone: `+1 415 555 01${82 + i}`,
            consent: true,
            createdAt: new Date(createdAt),
            answers: {
              create: [
                { fieldId: orgField.id, label: orgField.label, value: companies[i] },
                { fieldId: roleField.id, label: roleField.label, value: ticketKey === "tkt_student" ? "Student" : i % 2 ? "Designer" : "Founder" },
              ],
            },
          },
        });
      }
    }
  }

  const future = await prisma.event.findUnique({ where: { slug: "futureforward-2027" } });
  if (future) {
    const existingReports = await prisma.report.count({ where: { eventId: future.id } });
    if (!existingReports) {
      await prisma.report.create({
        data: { eventId: future.id, reason: "Misleading event information", details: "A participant requested a review of the venue details.", status: "OPEN" },
      });
    }
  }

  console.log("Seed complete.");
  if (password) console.log("Organizer: hello@luminacollective.com (password from SEED_ORGANIZER_PASSWORD or local dev default)");
  if (adminPassword)
    console.log("Admin: admin@gatherly.app (password from SEED_ADMIN_PASSWORD)");
}

main()
  .catch((error) => { console.error(error); process.exit(1); })
  .finally(() => prisma.$disconnect());
