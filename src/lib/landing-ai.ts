import type { EventItem, PageSection, TemplateContent } from "./types";
import { stringifyTemplateContent } from "./types";

const A = (name: string) => `/landing-template/assets/${name}`;

export const TEMPLATE_IMAGES = [
  "cloud-9.webp", "cloud-2.webp", "cloud-5.webp", "sun.webp", "moon.webp",
  "crystal.webp", "greek.webp", "council.webp", "arch-1.webp", "arch-3.webp",
  "amethyst.webp", "bowl.webp", "candle.webp", "compass.webp", "earth.webp",
  "mars.webp", "neptune.webp", "saturn.webp", "scroll.webp", "stones.webp",
].map((name) => ({ name, src: A(name) }));

function content(partial: TemplateContent): string {
  return stringifyTemplateContent(partial);
}

function sec(
  id: string,
  type: PageSection["type"],
  title: string,
  body: TemplateContent,
  position: number,
): PageSection {
  return {
    id,
    type,
    title,
    content: content(body),
    visible: true,
    position,
  };
}

/**
 * Auto-build a full Cosmic-Council-template landing page from the event.
 * Every string lands in editable section content (JSON), so the landing
 * inspector can change headings, copy, CTAs, stats, items and images.
 */
export function buildTemplateSections(
  event: Pick<
    EventItem,
    "id" | "name" | "category" | "description" | "date" | "venue" | "organizerName" | "tickets"
  >,
  prompt = "",
  style: "cosmic" | "minimal" | "editorial" = "cosmic",
): PageSection[] {
  const stamp = Date.now();
  const id = (name: string) => `${name}_${stamp}`;
  const firstWord = event.name.split(/\s+/)[0] || "Gatherly";
  const benefit =
    prompt.trim() ||
    (event.category === "Technology"
      ? "Ideas worth sharing, people worth meeting, and a day designed to be remembered."
      : event.category === "Design"
        ? "Candid stories, creative exchange, and beautiful disagreements — in one room."
        : event.category === "Business"
          ? "Practical thinking for people turning ambitious ideas into resilient companies."
          : event.description);

  const sections: PageSection[] = [
    sec(
      id("main"),
      "main",
      event.name,
      {
        kicker: `${event.category} · ${event.date} · ${event.venue}`,
        heading: "Make something worth gathering for.",
        sub: event.description,
        ctaPrimary: "Save your seat",
        ctaPrimaryHref: "#register",
        ctaSecondary: "See the schedule",
        ctaSecondaryHref: "#schedule",
      },
      0,
    ),
    sec(
      id("hero"),
      "hero",
      event.name,
      {
        kicker: `${event.category} · ${event.date} · ${event.venue}`,
        heading: event.name,
        sub: benefit,
        ctaPrimary: "Save your seat",
        ctaPrimaryHref: "#register",
        ctaSecondary: "See the details",
        ctaSecondaryHref: "#about",
        image: A("cloud-9.webp"),
      },
      0,
    ),
    sec(
      id("engine"),
      "engine",
      "Everything, computed for you",
      {
        heading: "Everything about the day,",
        accent: "planned for you",
        sub: `${event.description} Every detail below updates live from the organizer's page — who is coming, when doors open, and how to join.`,
        ctaPrimary: "Register interest",
        ctaPrimaryHref: "#register",
        image: A("council.webp"),
        stats: [
          { value: String(event.tickets?.length ?? 3), label: "ways to join" },
          { value: event.date.slice(5).replace("-", "/"), label: "save the date" },
        ],
      },
      1,
    ),
    sec(
      id("bento"),
      "bento",
      "Why this gathering",
      {
        heading: `Why ${firstWord}?`,
        items: [
          { num: "01", title: "Ideas worth sharing", body: "Honest conversations led by people doing meaningful work.", tag: "mint" },
          { num: "02", title: "People worth meeting", body: "A thoughtfully curated community, not a crowded room.", tag: "lilac" },
          { num: "03", title: "Leave with momentum", body: "Fresh perspective and practical next steps you can use Monday morning.", tag: "coral" },
        ],
      },
      2,
    ),
    sec(
      id("features"),
      "features",
      "Good to know",
      {
        heading: "Everything handled,",
        accent: "nothing to chase",
        sub: "Registration is free, takes about two minutes, and your seat is confirmed instantly.",
        items: [
          { title: "Free to attend", body: "Every ticket category is free. Valuable conversations should be accessible to everyone.", tag: "Ticket" },
          { title: "Instant confirmation", body: "Your seat, ticket code and a confirmation email arrive the moment you register.", tag: "Ticket" },
          { title: "Accessible by design", body: "Step-free routes, reserved seating and materials on request — just tell us in the form.", tag: "Access" },
          { title: "One clear answer", body: "Date, venue, schedule and contacts live on this page — no scattered threads.", tag: "Details" },
        ],
      },
      3,
    ),
    sec(
      id("steps"),
      "steps",
      "Three steps to your seat",
      {
        kicker: "Three steps to joining",
        heading: "In, in under two minutes",
        body: "One form. Instant confirmation. See you there.",
        ctaPrimary: "Save your seat",
        ctaPrimaryHref: "#register",
        items: [
          { title: "Tell us who you are", body: "Name, email and anything we should know." },
          { title: "Pick your ticket", body: "Free categories, limited seats on some." },
          { title: "Show your code at the door", body: "Your confirmation carries a check-in QR." },
        ],
      },
      4,
    ),
    sec(
      id("showcase"),
      "showcase",
      "One sky, many ways in",
      {
        heading: "Ways to take part",
        sub: "Everything below is editable — swap these for your own sessions, speakers or sponsors.",
        items: [
          { title: "Talks & panels", body: "Candid sessions led by people doing the work.", tag: A("photo-nebula.webp") },
          { title: "Workshops", body: "Roll up your sleeves and leave with something made.", tag: A("photo-aurora.webp") },
          { title: "Community space", body: "Coffee, conversation and the connections that outlast the day.", tag: A("photo-comet.webp") },
        ],
      },
      4,
    ),
    sec(
      id("stack"),
      "stack",
      "The day, hour by hour",
      {
        heading: "How the day flows",
        accent: "at a glance",
        items: [
          { num: "01", title: "Doors & coffee", body: "Arrive, settle in, and meet your fellow attendees." },
          { num: "02", title: "Opening session", body: "We set the scene and introduce the day." },
          { num: "03", title: "Breakouts & workshops", body: "Choose your track — every room is small by design." },
          { num: "04", title: "Closing circle", body: "Reflections, introductions, and conversations worth continuing." },
        ],
      },
      5,
    ),
    sec(
      id("rituals"),
      "rituals",
      "Made to be experienced",
      {
        kicker: "More than a schedule",
        heading: "Made to be experienced, not just attended",
        ctaPrimary: "Save your seat",
        ctaPrimaryHref: "#register",
        ctaSecondary: "See the steps",
        ctaSecondaryHref: "#steps",
        note: "Breath, coffee, conversation — the in-between moments are designed too.",
      },
      6,
    ),
    sec(
      id("sky"),
      "sky",
      "Today's sky",
      {
        kicker: "Computed live on this page",
        heading: "Explore today's sky",
        sub: "A little gift from the template — planetary positions computed in your browser right now, approximate to a degree or so.",
        items: [],
      },
      7,
    ),
    sec(
      id("cta"),
      "cta",
      "Save your seat",
      {
        heading: "Your seat is waiting at",
        accent: event.name,
        ctaPrimary: "Save your seat",
        ctaPrimaryHref: "#register",
        sub: `Hosted by ${event.organizerName} · ${event.venue}`,
      },
      8,
    ),
    sec(
      id("ask"),
      "ask",
      "Ask once",
      {
        kicker: event.organizerName,
        heading: "Ask",
        accent: "One form · instant confirmation",
        sub: "Your first seat is free",
        ctaPrimary: (event.name.split(/\s+/).slice(-1)[0] || "TOGETHER").toUpperCase(),
        ctaSecondary: "Save your seat",
        ctaSecondaryHref: "#register",
        body: "Two minutes, instant confirmation — see you there.",
      },
      9,
    ),
  ];

  const ordered = sections.map((s, i) => ({ ...s, position: i }));
  if (style === "minimal") {
    return ordered.map((s) =>
      s.type === "hero"
        ? { ...s, content: content({ ...JSON.parse(s.content), image: undefined }) }
        : s,
    );
  }
  return ordered;
}

export const AUTO_STYLES = [
  { id: "cosmic", label: "Cosmic template", blurb: "Sunrise hero, bento, glass cards" },
  { id: "minimal", label: "Minimal", blurb: "Same sections, calmer hero" },
  { id: "editorial", label: "Editorial", blurb: "Full template, louder type" },
] as const;
