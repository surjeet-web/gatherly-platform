"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { motion } from "motion/react";
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Flag,
  Heart,
  KeyRound,
  LocateFixed,
  Mail,
  MapPin,
  Menu,
  Minus,
  Plus,
  Share2,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import type { EventItem, Registration } from "@/lib/types";
import { parseTemplateContent } from "@/lib/types";
import { usePlatform } from "@/lib/store";
import { downloadFile, formatDate } from "@/lib/utils";
import {
  DEFAULT_MOMENTS,
  DEFAULT_SCHEDULE,
  DEFAULT_VENUES,
  type MainFaq,
  type MainScheduleItem,
} from "@/lib/landing-main-data";
import { cn } from "@/lib/utils";

const A = (name: string) => `/landing-main/${name}`;
const PASS_KEY = "gatherly_last_pass_v1";
const SAVED_KEY = "gatherly_saved_sessions_v1";

interface PassData {
  name: string;
  email: string;
  code: string;
}

function useRevealOnScroll() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal-item");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.1 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

export function MainLanding({
  event,
  registrationCount = 0,
  recentCount = 0,
  dailyCounts = [],
  recentRegistrations = [],
  onRegister,
  onShare,
  onReport,
}: {
  event: EventItem;
  registrationCount?: number;
  recentCount?: number;
  dailyCounts?: { label: string; count: number }[];
  recentRegistrations?: { name: string; createdAt: string }[];
  onRegister: () => void;
  onShare?: () => void;
  onReport?: () => void;
}) {
  const { state, register } = usePlatform();
  const [scrollPct, setScrollPct] = useState(0);
  const [bgShift, setBgShift] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pass, setPass] = useState<PassData | null>(null);
  const [qr, setQr] = useState("");
  const [tab, setTab] = useState<"pass" | "ticket" | "workspace">("pass");
  const [ticketId, setTicketId] = useState("");
  const [busy, setBusy] = useState(false);
  const [passError, setPassError] = useState("");
  const [accent, setAccent] = useState("#429937");
  const [accentName, setAccentName] = useState("Meadow");
  const [savedSessions, setSavedSessions] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
    } catch {
      return [];
    }
  });
  const [momentsIndex, setMomentsIndex] = useState(0);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [detail, setDetail] = useState<{
    title: string;
    body: string;
    cta?: string;
  } | null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<number | null>(null);

  const mainSection = event.sections.find((s) => s.type === "main");
  const mainContent = mainSection ? parseTemplateContent(mainSection.content) : null;
  const liveCount = Math.max(
    registrationCount,
    state.registrations.filter((r) => r.eventId === event.id).length,
  );
  const seatPct = Math.min(
    100,
    Math.round((liveCount / Math.max(1, event.capacity)) * 100),
  );

  const scheduleItems: MainScheduleItem[] = useMemo(() => {
    const sec = event.sections.find((s) => s.type === "schedule");
    if (sec) {
      try {
        const parsed = JSON.parse(sec.content);
        if (Array.isArray(parsed.items) && parsed.items.length) {
          return parsed.items.map((item: { title: string; body: string; tag?: string }, i: number) => ({
            id: `s${i + 1}`,
            time: item.tag || `${9 + i}:00`,
            track: item.tag ? "Session" : "Session",
            title: item.title,
            speaker: item.body,
            location: event.venue,
          }));
        }
      } catch {
        /* defaults below */
      }
    }
    if (event.slug === "futureforward-2027") return DEFAULT_SCHEDULE;
    return [
      { id: "g1", time: event.startTime, track: "Opening", title: "Doors & welcome", speaker: event.organizerName, location: event.venue },
      { id: "g2", time: event.startTime, track: "Sessions", title: event.name, speaker: event.organizerName, location: event.venue },
      { id: "g3", time: event.endTime, track: "Closing", title: "Closing gathering", speaker: event.organizerName, location: event.venue },
    ];
  }, [event]);

  const faqItems = useMemo<MainFaq[]>(() => {
    const sec = event.sections.find((s) => s.type === "faq");
    if (sec) {
      try {
        const parsed = JSON.parse(sec.content);
        if (Array.isArray(parsed.items) && parsed.items.length)
          return parsed.items.map((item: { title: string; body: string }) => ({
            q: item.title,
            a: item.body,
          }));
      } catch {
        /* defaults */
      }
    }
    return [
      { q: `Is ${event.name} really free?`, a: `Yes — every ticket category for ${event.name} is free (${event.tickets.map((t) => t.name).join(", ")}). Register in about two minutes and your QR pass is instant.` },
      { q: `How does check-in work for ${event.name}?`, a: `Once you register, your pass flips into a holographic digital ticket with a QR code. Show it at the door on ${formatDate(event.date)} at ${event.venue} — length ${event.startTime}–${event.endTime}.` },
      { q: "Can I manage capacity limits and see who's coming?", a: `Organizers track real-time capacity (${liveCount} of ${event.capacity} seats claimed so far) and export every participant detail from the workspace.` },
      { q: "Can attendees save specific sessions and locations to their pass?", a: "Yes — bookmark sessions in the schedule above and save venue spots on the map; both stay on this device for the day." },
    ];
  }, [event, liveCount]);

  const venues = useMemo(() => {
    const items = mainContent?.items;
    if (items && items.length >= 3) {
      return items.map((item, i) => ({
        id: `v${i + 1}`,
        name: item.title,
        zone: DEFAULT_VENUES[i % DEFAULT_VENUES.length].zone,
        theme: DEFAULT_VENUES[i % DEFAULT_VENUES.length].theme,
        time: DEFAULT_VENUES[i % DEFAULT_VENUES.length].time,
        capacity: DEFAULT_VENUES[i % DEFAULT_VENUES.length].capacity,
        image: item.tag && item.tag.startsWith("/") ? item.tag : DEFAULT_VENUES[i % DEFAULT_VENUES.length].image,
        desc: item.body,
      }));
    }
    // Live: the event's own venue first, then every distinct schedule location.
    const byLocation = new Map<string, { count: number; firstTime: string; track: string }>();
    for (const item of scheduleItems) {
      const cur = byLocation.get(item.location) || { count: 0, firstTime: item.time, track: item.track };
      cur.count += 1;
      byLocation.set(item.location, cur);
    }
    const images = ["/landing-main/pavilion.jpg", "/landing-main/workshop.jpg", "/landing-main/lakeside.jpg", "/landing-main/lanterns.jpg"];
    const derived = [
      {
        id: "main-venue",
        name: event.venue,
        zone: "Main venue",
        theme: event.category,
        time: `${event.startTime} – ${event.endTime}`,
        capacity: `${event.capacity} Seats`,
        image: images[0],
        desc: `${event.name} at ${event.venue}, hosted by ${event.organizerName} on ${formatDate(event.date)}. ${liveCount} guests already claimed their seats.`,
      },
      ...Array.from(byLocation.entries())
        .filter(([name]) => name !== event.venue)
        .map(([name, meta], i) => ({
          id: `loc-${i + 1}`,
          name,
          zone: meta.track,
          theme: meta.track,
          time: meta.firstTime,
          capacity: `${meta.count} session${meta.count > 1 ? "s" : ""}`,
          image: images[(i + 1) % images.length],
          desc: `${meta.count} session${meta.count > 1 ? "s" : ""} run here during ${event.name}, starting ${meta.firstTime}.`,
        })),
    ];
    return derived;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainSection?.content, scheduleItems, event, liveCount]);

  const notices = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const firstSession = scheduleItems[0];
    return [
      {
        id: "live",
        tag: "Live Event",
        title: `${event.name} — ${liveCount} of ${event.capacity} seats claimed`,
        date: today,
        body: `Sign in or claim your seat right from the hero portal. Gatherly issues an instant QR pass with zero paper tickets. ${event.description}`,
      },
      {
        id: "tickets",
        tag: "Tickets",
        title: `${event.tickets.map((t) => t.name).join(" · ")} — ${Math.max(0, event.capacity - liveCount)} seats left`,
        date: today,
        body: `${event.tickets.map((t) => `${t.name} (${t.capacity} seats)`).join(", ")}. Registration ${event.registrationOpen ? "is open now" : "is currently paused"} — every category is free.`,
      },
      {
        id: "schedule",
        tag: "Schedule",
        title: firstSession ? `${firstSession.title} opens the day` : "Schedule coming soon",
        date: today,
        body: firstSession ? `${firstSession.time} · ${firstSession.speaker} · ${firstSession.location}. Browse the full running order below.` : "The running order will appear here once the organizer publishes it.",
      },
      {
        id: "venue",
        tag: "Venue",
        title: `${event.venue} — ${formatDate(event.date)}`,
        date: today,
        body: `Hosted by ${event.organizerName}. Doors ${event.startTime}–${event.endTime}. Explore the spaces on the venue map below.`,
      },
    ];
  }, [event, liveCount, scheduleItems]);

  const moments = useMemo(() => {
    const fromProps = recentRegistrations.map((r, i) => ({
      id: `live-${i}`,
      handle: `@${r.name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}`,
      caption: `${r.name} just claimed a seat at ${event.name}`,
      likes: 40 + ((i * 53) % 180),
      image: [`/landing-main/lanterns.jpg`, `/landing-main/workshop.jpg`, `/landing-main/lakeside.jpg`, `/landing-main/pavilion.jpg`, `/landing-main/hero.jpg`][i % 5],
    }));
    const fromStore = state.registrations
      .filter((r) => r.eventId === event.id)
      .slice(0, 5)
      .map((r, i) => ({
        id: r.id,
        handle: `@${r.name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}`,
        caption: `${r.name} is coming to ${event.name}`,
        likes: 40 + ((i * 53) % 180),
        image: [`/landing-main/lanterns.jpg`, `/landing-main/workshop.jpg`, `/landing-main/lakeside.jpg`, `/landing-main/pavilion.jpg`, `/landing-main/hero.jpg`][i % 5],
      }));
    const live = fromProps.length ? fromProps : fromStore;
    return live.length >= 3 ? live : [...live, ...DEFAULT_MOMENTS].slice(0, 5);
  }, [recentRegistrations, state.registrations, event]);

  useRevealOnScroll();

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
      setBgShift(window.scrollY * 0.12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const link = document.createElement("link");
    link.id = "landing-main-css";
    link.rel = "stylesheet";
    link.href = "/landing-main/template.css";
    if (!document.getElementById("landing-main-css")) document.head.appendChild(link);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PASS_KEY);
      if (raw) setPass(JSON.parse(raw) as PassData);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!pass) return;
    QRCode.toDataURL(
      `${window.location.origin}/confirmation/${pass.code}`,
      { width: 220, margin: 1 },
    ).then(setQr);
  }, [pass]);

  function showToast(text: string) {
    setToast(text);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3200);
  }

  function savePass(data: PassData) {
    setPass(data);
    try {
      localStorage.setItem(PASS_KEY, JSON.stringify(data));
    } catch {
      /* ignore */
    }
  }

  async function lookupPass(identifier: string) {
    setBusy(true);
    setPassError("");
    try {
      const res = await fetch(
        `/api/registrations/${encodeURIComponent(identifier)}`,
        { credentials: "include" },
      );
      if (!res.ok) throw new Error("not found");
      const data = (await res.json()) as {
        registration: { name: string; email: string; publicId?: string; id: string };
      };
      const reg = data.registration;
      savePass({
        name: reg.name,
        email: reg.email,
        code: reg.publicId || reg.id,
      });
      showToast("Pass found — welcome back!");
    } catch {
      setPassError("We couldn’t find a pass for that Ticket ID.");
    } finally {
      setBusy(false);
    }
  }


  const sparkMax = Math.max(1, ...dailyCounts.map((d) => d.count));
  const sparkPoints = dailyCounts
    .map(
      (d, i) =>
        `${(i / Math.max(1, dailyCounts.length - 1)) * 100},${34 - (d.count / sparkMax) * 28}`,
    )
    .join(" ");

  return (
    <div className="eco-root antialiased" style={{ ["--eco-green" as string]: accent }}>
      <div id="scrollProgress" style={{ width: `${scrollPct}%` }} />

      {/* ── Floating glass nav ── */}
      <header className="fixed top-3 left-1/2 z-50 w-[94%] max-w-6xl -translate-x-1/2">
        <nav className="flex items-center justify-between gap-3 rounded-full border border-emerald-900/10 bg-white/95 px-4 py-2.5 shadow-lg shadow-emerald-950/5 backdrop-blur-md sm:px-6">
          <a href="#login-hero" className="group flex shrink-0 items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-extrabold text-white shadow-sm transition-transform group-hover:scale-105" style={{ background: accent }}>
              G
            </span>
            <span className="font-display text-base font-extrabold tracking-tight text-[#1e2f23] sm:text-lg">
              gatherly
            </span>
          </a>
          <div className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#about" className="transition-colors hover:text-[#429937]">About</a>
            <a href="#schedule" className="transition-colors hover:text-[#429937]">Schedule</a>
            <a href="#venue" className="transition-colors hover:text-[#429937]">Venue</a>
            <a href="#faqs" className="transition-colors hover:text-[#429937]">FAQs</a>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-[#1e2f23] transition-colors hover:text-[#429937] sm:inline-flex sm:text-sm"
            >
              <span className={cn("h-2 w-2 rounded-full animate-pulse", pass ? "bg-[#429937]" : "bg-amber-400")} />
              <span>{pass ? pass.name.split(" ")[0] : "Sign in"}</span>
            </Link>
            <button
              type="button"
              onClick={onRegister}
              className="btn-shimmer inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white shadow-sm transition-all sm:text-sm"
              style={{ background: accent }}
            >
              <span>Get started</span>
            </button>
            <button
              type="button"
              aria-label="Toggle menu"
              className="rounded-full p-2 text-slate-700 hover:bg-emerald-50 md:hidden"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>
        {mobileOpen && (
          <div className="mt-2 flex flex-col gap-1 rounded-2xl border border-emerald-900/10 bg-white/95 p-3 text-sm font-medium text-slate-700 shadow-xl backdrop-blur-md md:hidden">
            {[
              ["#about", "About"],
              ["#schedule", "Schedule"],
              ["#venue", "Venue"],
              ["#faqs", "FAQs"],
              ["/login", "Sign in"],
            ].map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 hover:bg-emerald-50">
                {label}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* ── Hero ── */}
      <section id="login-hero" className="hero-stage flex flex-col justify-center px-4 pb-32 pt-28 sm:px-6 sm:pt-32 sm:pb-36">
        <div
          className="hero-bg-layer"
          style={{
            backgroundImage: "url(/landing-main/hero.jpg)",
            transform: `translateY(${bgShift}px) scale(1.08)`,
          }}
          aria-hidden
        />
        <div className="hero-vignette" aria-hidden />
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <svg className="cloud-float-1 absolute left-[5%] top-16 w-32 opacity-85 sm:w-44" viewBox="0 0 180 70" fill="none">
            <path d="M25 56h126a20 20 0 0 0 2-40 28 28 0 0 0-53-8 22 22 0 0 0-37 12 18 18 0 0 0-38 36Z" fill="#ffffff" fillOpacity="0.9" />
          </svg>
          <svg className="cloud-float-2 absolute right-[6%] top-24 w-36 opacity-80 sm:w-48" viewBox="0 0 180 70" fill="none">
            <path d="M25 56h126a20 20 0 0 0 2-40 28 28 0 0 0-53-8 22 22 0 0 0-37 12 18 18 0 0 0-38 36Z" fill="#ffffff" fillOpacity="0.88" />
          </svg>
          <svg className="bird-glide absolute left-[32%] top-32 h-6 w-10 text-white/80" viewBox="0 0 48 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M4 16 Q12 6 20 14 Q28 6 36 16" />
          </svg>
        </div>

        <div className="relative z-20 mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="text-left lg:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-white/95 px-4 py-1.5 shadow-md backdrop-blur-md">
              <span className="h-2 w-2 animate-ping rounded-full" style={{ background: accent }} />
              <span className="text-xs font-bold tracking-wide text-[#2c6e24]">
                {mainContent?.kicker || "The event platform for thoughtful organizers"}
              </span>
            </div>
            <h1 className="font-display mb-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-white drop-shadow-[0_4px_18px_rgba(14,38,18,0.65)] sm:text-5xl lg:text-6xl">
              {mainContent?.heading || "Make something worth gathering for."}
            </h1>
            <p className="mb-8 max-w-xl text-base font-medium leading-relaxed text-white/95 drop-shadow-[0_2px_10px_rgba(14,38,18,0.65)] sm:text-lg">
              {event.description}
            </p>
            <div className="mb-5 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onRegister}
                className="btn-shimmer inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-emerald-950/30 transition-all active:scale-[0.98] sm:text-base"
                style={{ background: accent }}
              >
                <span>{mainContent?.ctaPrimary || "Save your seat"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#schedule"
                className="inline-flex items-center gap-2 rounded-full border border-white/50 bg-white/85 px-6 py-3.5 text-sm font-bold text-[#1e2f23] shadow-lg backdrop-blur transition-all hover:bg-white sm:text-base"
              >
                <span>See the schedule</span>
              </a>
            </div>
            <p className="text-xs font-semibold text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
              Free to explore · No credit card required
            </p>
          </div>

          <div className="mx-auto w-full max-w-lg space-y-4 lg:col-span-6 lg:ml-auto">
            <div className="relative rounded-[26px] border-2 border-white bg-white/95 p-5 shadow-[0_22px_50px_-15px_rgba(16,48,22,0.45)] backdrop-blur-xl sm:p-6">
              <div className="float-badge absolute -top-3.5 right-5 flex items-center gap-1.5 rounded-full bg-[#1e2f23] px-3.5 py-1 text-[11px] font-bold text-lime-300 shadow-lg">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>+{recentCount} registrations this week</span>
              </div>
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-extrabold text-white shadow-sm" style={{ background: accent }}>
                    {event.name.slice(0, 1)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#e9f5e6] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#2c6e24]">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: accent }} />
                        Live now
                      </span>
                      <span className="text-xs font-semibold text-slate-400">{event.category}</span>
                    </div>
                    <h2 className="font-display mt-0.5 text-lg font-extrabold text-[#1e2f23] sm:text-xl">{event.name}</h2>
                  </div>
                </div>
              </div>
              <p className="mb-4 text-xs text-slate-600 sm:text-sm">{event.description}</p>
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#dcecd8] bg-[#f4f9f3] p-3.5 sm:flex-row sm:items-center">
                <div className="flex-1">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#1e2f23]">
                    <span>{liveCount} / {event.capacity} seats</span>
                    <span style={{ color: accent }}>{seatPct}% claimed</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#dcecd8]">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${seatPct}%`, background: `linear-gradient(90deg, ${accent}, #74c658)` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRegister}
                  className="shrink-0 rounded-full bg-[#1e2f23] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#429937] active:scale-95"
                >
                  Register
                </button>
              </div>
            </div>

            {/* 3D flip portal */}
            <div className="flip-scene w-full">
              <div className={cn("flip-card-inner", pass && "is-flipped")}>
                <div className="flip-face rounded-[26px] border-2 border-white bg-white/95 p-5 text-left shadow-[0_24px_60px_-15px_rgba(16,48,22,0.45)] backdrop-blur-xl sm:p-6">
                  <div className="mb-4 grid grid-cols-3 gap-1 rounded-full bg-[#eef5ec] p-1 text-xs font-semibold">
                    {(
                      [
                        ["pass", "Sign In"],
                        ["ticket", "Ticket ID"],
                        ["workspace", "New Seat"],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => { setTab(value); setPassError(""); }}
                        className={cn(
                          "rounded-full py-2 transition-all",
                          tab === value ? "text-white shadow-sm" : "text-[#37523a] hover:text-[#1e2f23]",
                        )}
                        style={tab === value ? { background: accent } : undefined}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {tab === "pass" && (
                    <form
                      className="space-y-3"
                      onSubmit={(e) => { e.preventDefault(); void lookupPass(ticketId); }}
                    >
                      <label className="mb-1 ml-1 block text-xs font-semibold text-slate-600" htmlFor="ml-pass-code">Ticket ID — from your confirmation</label>
                      <input
                        id="ml-pass-code"
                        required
                        value={ticketId}
                        onChange={(e) => setTicketId(e.target.value)}
                        placeholder="GR-2026-XXXXXXXX"
                        className="w-full rounded-full border border-[#d6e7d2] bg-[#f7faf6] px-4 py-2.5 text-sm text-[#1e2f23] transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#429937]"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/25 transition-all active:scale-[0.98] disabled:opacity-60"
                        style={{ background: accent }}
                      >
                        <span>{busy ? "Finding your pass…" : `Enter ${event.name}`}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                      <p className="text-center text-[11px] text-slate-400">
                        Your Ticket ID is your passcode — keep it from your confirmation page.
                      </p>
                    </form>
                  )}

                  {tab === "ticket" && (
                    <form
                      className="space-y-3"
                      onSubmit={(e) => { e.preventDefault(); void lookupPass(ticketId); }}
                    >
                      <label className="mb-1 ml-1 block text-xs font-semibold text-slate-600" htmlFor="ml-ticket">Ticket ID — from your confirmation email</label>
                      <input
                        id="ml-ticket"
                        required
                        value={ticketId}
                        onChange={(e) => setTicketId(e.target.value)}
                        placeholder="GR-2026-XXXXXXXX"
                        className="w-full rounded-full border border-[#d6e7d2] bg-[#f7faf6] px-4 py-2.5 text-sm text-[#1e2f23] transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#429937]"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/25 transition-all active:scale-[0.98] disabled:opacity-60"
                        style={{ background: accent }}
                      >
                        <span>{busy ? "Looking up…" : "Show my pass"}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  )}

                  {tab === "workspace" && (
                    <div className="space-y-3">
                      <p className="text-sm leading-relaxed text-slate-500">
                        Registration uses the full form for this event — ticket options,
                        all questions, and your confirmation ticket.
                      </p>
                      <button
                        type="button"
                        onClick={onRegister}
                        className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white shadow-lg shadow-emerald-700/25 transition-all active:scale-[0.98]"
                        style={{ background: accent }}
                      >
                        <Sparkles className="h-4 w-4" />
                        <span>Open registration form</span>
                      </button>
                    </div>
                  )}

                  {passError && (
                    <p className="mt-3 rounded-2xl bg-[#fbeeе8] bg-[#fbeee9] px-4 py-2.5 text-[12px] font-medium text-[#8f2f1d]" role="alert">
                      {passError}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-3">
                                        <span className="text-[11px] font-medium text-slate-400">Instant QR Wristband</span>
                  </div>
                </div>

                {pass && (
                  <div className="flip-face flip-face-back holo-sheen flex flex-col justify-between rounded-[26px] border-2 border-emerald-200/60 p-5 text-left text-white shadow-[0_24px_60px_-15px_rgba(16,48,22,0.5)] sm:p-6">
                    <div className="relative z-10">
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                          <span className="h-1.5 w-1.5 rounded-full bg-lime-300" />
                          {event.name} · Confirmed
                        </span>
                        <span className="font-mono text-[10px] opacity-80">{pass.code}</span>
                      </div>
                      <h3 className="font-display mt-3 text-xl font-extrabold">{pass.name}</h3>
                      <p className="text-sm text-white/85">{pass.email}</p>
                      <p className="mt-1 text-xs text-white/70">
                        {formatDate(event.date)} · {event.startTime}–{event.endTime} · {event.venue}
                      </p>
                    </div>
                    <div className="relative z-10 mt-4 flex items-end justify-between gap-3">
                      <div className="flex gap-2">
                        <Link
                          href={`/confirmation/${pass.code}`}
                          className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#1e2f23] shadow transition hover:bg-[#e9f5e6]"
                        >
                          View ticket
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setPass(null);
                            try { localStorage.removeItem(PASS_KEY); } catch { /* ignore */ }
                          }}
                          className="rounded-full border border-white/40 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/10"
                        >
                          Reset card
                        </button>
                      </div>
                      {qr && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={qr} alt="Ticket QR code" className="h-20 w-20 rounded-xl bg-white p-1.5" />
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <svg className="absolute bottom-[-1px] left-0 z-10 w-full" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden style={{ height: 70 }}>
          <path d="M0,64 C240,110 480,10 720,40 C960,70 1200,110 1440,50 L1440,90 L0,90 Z" fill="#ffffff" />
        </svg>
      </section>

      {/* ── Pillars ── */}
      <section id="about" className="bg-[#f1f7ef] px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="reveal-item mb-10 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-[#429937]">Everything in its place</p>
            <h2 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-[#1e2f23] sm:text-4xl">
              Less admin. More <span style={{ color: accent }}>atmosphere.</span>
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            <article className="pillar-card reveal-item rounded-[26px] border border-[#dcecd8] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm" style={{ background: accent }}>
                  <Sparkles className="h-5 w-5" />
                </span>
                <h3 className="font-display text-lg font-bold text-[#1e2f23]">Build without boundaries</h3>
              </div>
              <p className="mb-4 text-sm leading-relaxed text-slate-600">
                Compose a beautiful landing page from expressive sections, then make it unmistakably yours.
              </p>
              <div className="rounded-2xl border border-[#dcecd8] bg-[#f7faf6] p-3.5">
                <p className="mb-2 text-[11px] font-bold text-slate-500">
                  Theme · {accentName}
                </p>
                <div className="flex gap-2">
                  {[
                    ["#429937", "Meadow"],
                    ["#2f6f6d", "Lagoon"],
                    ["#e2622f", "Ember"],
                    ["#6f56d9", "Iris"],
                    ["#1e2f23", "Forest"],
                  ].map(([hex, name]) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Theme ${name}`}
                      onClick={() => { setAccent(hex); setAccentName(name); showToast(`${name} theme applied`); }}
                      className={cn("h-7 w-7 rounded-full border-2 transition-transform hover:scale-110", accent === hex ? "border-[#1e2f23]" : "border-white shadow")}
                      style={{ background: hex }}
                    />
                  ))}
                </div>
              </div>
            </article>

            <article className="pillar-card reveal-item rounded-[26px] border border-[#dcecd8] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm" style={{ background: accent }}>
                  <Check className="h-5 w-5" />
                </span>
                <h3 className="font-display text-lg font-bold text-[#1e2f23]">Welcome every participant</h3>
              </div>
              <p className="mb-4 text-sm leading-relaxed text-slate-600">
                Dynamic forms, free ticket categories, and real-time capacity — no spreadsheets required.
              </p>
              <div className="rounded-2xl border border-[#dcecd8] bg-[#f7faf6] p-3.5">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#1e2f23]">
                  <span>{liveCount} / {event.capacity} seats</span>
                  <span style={{ color: accent }}>{seatPct}%</span>
                </div>
                <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-[#dcecd8]">
                  <div className="h-full rounded-full transition-all duration-700" style={{ width: `${seatPct}%`, background: `linear-gradient(90deg, ${accent}, #74c658)` }} />
                </div>
                <button
                  type="button"
                  onClick={onRegister}
                  className="w-full rounded-full py-2 text-xs font-bold text-white transition-all active:scale-[0.98]"
                  style={{ background: accent }}
                >
                  Add my seat
                </button>
              </div>
            </article>

            <article className="pillar-card reveal-item rounded-[26px] border border-[#dcecd8] bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-sm" style={{ background: accent }}>
                  <TrendingUp className="h-5 w-5" />
                </span>
                <h3 className="font-display text-lg font-bold text-[#1e2f23]">Keep the big picture</h3>
              </div>
              <p className="mb-4 text-sm leading-relaxed text-slate-600">
                Track registrations, export details, and manage every event from one calm workspace.
              </p>
              <div className="rounded-2xl border border-[#dcecd8] bg-[#f7faf6] p-3.5">
                {dailyCounts.length > 1 ? (
                  <svg viewBox="0 0 100 36" className="mb-2 h-10 w-full" preserveAspectRatio="none" aria-hidden>
                    <polyline points={sparkPoints} fill="none" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                  </svg>
                ) : (
                  <p className="mb-2 text-[11px] text-slate-400">Registrations will chart here as they arrive.</p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    downloadFile(
                      "\uFEFF" + ["Date,Registrations", ...dailyCounts.map((d) => `"${d.label}",${d.count}`)].join("\n"),
                      `${event.slug}-growth.csv`,
                    );
                    showToast("Growth snapshot exported");
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#cfe3c9] bg-white py-2 text-xs font-bold text-[#2c6e24] transition hover:bg-[#e9f5e6]"
                >
                  <Download className="h-3.5 w-3.5" /> Export guest list snapshot
                </button>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ── Notices ── */}
      <section className="bg-white px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="reveal-item mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.22em] text-[#429937]">Live from the workspace</p>
              <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#1e2f23] sm:text-4xl">
                Fresh off the <span style={{ color: accent }}>notice board</span>
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-400">{notices.length} updates · newest first</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {notices.map((notice, i) => (
              <button
                key={notice.id}
                type="button"
                onClick={() => setDetail({ title: notice.title, body: notice.body })}
                className="notice-card reveal-item rounded-[24px] border border-[#e2eee0] bg-[#fdfefb] p-5 text-left shadow-sm"
                style={{ transitionDelay: `${i * 60}ms` }}
              >
                <span className="mb-3 inline-block rounded-full bg-[#e9f5e6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#2c6e24]">
                  {notice.tag}
                </span>
                <h3 className="font-display text-[15px] font-bold leading-snug text-[#1e2f23]">{notice.title}</h3>
                <p className="mt-1 text-[11px] font-medium text-slate-400">{formatDate(notice.date)}</p>
                <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-slate-600">{notice.body}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-bold" style={{ color: accent }}>
                  Read more <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Schedule ── */}
      <ScheduleSection items={scheduleItems} saved={savedSessions} onToggleSave={(id, title) => {
        setSavedSessions((prev) => {
          const next = prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id];
          try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch { /* ignore */ }
          showToast(prev.includes(id) ? `Removed “${title}” from your pass` : `Saved “${title}” to your pass`);
          return next;
        });
      }} />

      {/* ── Venue explorer ── */}
      <VenueSection venues={venues} onDetail={(v) => setDetail({ title: v.name, body: v.desc, cta: `Save ${v.name}` })} showToast={showToast} />

      {/* ── FAQ ── */}
      <section id="faqs" className="bg-[#f1f7ef] px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="reveal-item mb-8 text-center">
            <p className="text-xs font-bold uppercase tracking-[.22em] text-[#429937]">FAQ</p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#1e2f23] sm:text-4xl">
              Questions, <span style={{ color: accent }}>answered</span>
            </h2>
          </div>
          <div className="mx-auto grid max-w-4xl gap-3">
            {faqItems.map((faq, i) => (
              <details key={i} className="reveal-item group rounded-[22px] border border-[#dcecd8] bg-white px-6 py-1 shadow-sm">
                <summary className="flex cursor-pointer items-center justify-between gap-3 py-4 text-[15px] font-bold text-[#1e2f23] marker:hidden">
                  {faq.q}
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#e9f5e6] text-[#2c6e24] transition-transform group-open:rotate-45">
                    <Plus className="h-4 w-4" />
                  </span>
                </summary>
                <p className="pb-5 text-sm leading-relaxed text-slate-600">{faq.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Moments ── */}
      <section className="overflow-hidden bg-white px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <div className="reveal-item mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.22em] text-[#429937]">Community moments</p>
              <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#1e2f23] sm:text-4xl">
                From the <span style={{ color: accent }}>gathering</span>
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="mr-2 font-mono text-xs text-slate-400">
                {momentsIndex + 1} / {moments.length}
              </span>
              <button type="button" aria-label="Previous moment" onClick={() => setMomentsIndex((i) => (i - 1 + moments.length) % moments.length)} className="grid h-10 w-10 place-items-center rounded-full border border-[#dcecd8] bg-white text-[#2c6e24] shadow-sm transition hover:bg-[#e9f5e6]">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" aria-label="Next moment" onClick={() => setMomentsIndex((i) => (i + 1) % moments.length)} className="grid h-10 w-10 place-items-center rounded-full border border-[#dcecd8] bg-white text-[#2c6e24] shadow-sm transition hover:bg-[#e9f5e6]">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="reveal-item relative overflow-hidden rounded-[28px] shadow-xl shadow-emerald-950/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={moments[momentsIndex].image} alt={moments[momentsIndex].caption} className="h-[380px] w-full object-cover sm:h-[440px]" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-6">
              <div className="text-white">
                <p className="text-xs font-bold text-lime-300">{moments[momentsIndex].handle}</p>
                <p className="font-display mt-1 max-w-xl text-lg font-bold sm:text-2xl">
                  {moments[momentsIndex].caption}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const id = moments[momentsIndex].id;
                  setLiked((prev) => ({ ...prev, [id]: !prev[id] }));
                }}
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/90 px-4 py-2 text-xs font-bold text-[#1e2f23] shadow transition hover:bg-white"
              >
                <Heart className={cn("h-4 w-4", liked[moments[momentsIndex].id] && "fill-[#e2563f] text-[#e2563f]")} />
                {moments[momentsIndex].likes + (liked[moments[momentsIndex].id] ? 1 : 0)}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-[#14231a] px-4 pb-10 pt-16 text-white sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold text-white" style={{ background: accent }}>G</span>
                <span className="font-display text-lg font-extrabold tracking-tight">gatherly</span>
              </div>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
                {event.description} Positions computed live; details written in plain words.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" onClick={onRegister} className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#14231a] transition hover:bg-[#e9f5e6]">
                  Get my pass
                </button>
                {onShare && (
                  <button type="button" onClick={onShare} className="flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/10">
                    <Share2 className="h-3.5 w-3.5" /> Share
                  </button>
                )}
                {onReport && (
                  <button type="button" onClick={onReport} className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-white/60 transition hover:text-white">
                    <Flag className="h-3.5 w-3.5" /> Report
                  </button>
                )}
              </div>
            </div>
            {[
              ["Explore", [["About", "#about"], ["Schedule", "#schedule"], ["Venue", "#venue"], ["FAQs", "#faqs"]]],
              ["This event", [["Seats", "#login-hero"], ["Moments", "#login-hero"], ["Register", "#login-hero"]]],
              ["Organizer", [["Contact", `mailto:${event.contactEmail}`], ["Workspace", "/dashboard"]]],
            ].map(([title, links]) => (
              <div key={title as string}>
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-white/40">{title as string}</p>
                <ul className="space-y-2 text-sm text-white/70">
                  {(links as [string, string][]).map(([label, href]) => (
                    <li key={label}>
                      <a href={href} className="transition-colors hover:text-white">{label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-[11px] text-white/45">
            <p>
              © {new Date().getFullYear()} {event.organizerName}. Sample visuals via Gatherly template; live counts update from the database.
            </p>
            <button
              type="button"
              onClick={() => document.getElementById("login-hero")?.scrollIntoView({ behavior: "smooth" })}
              className="rounded-full bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
            >
              {pass ? `My pass · ${pass.code}` : "Get a pass"}
            </button>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-white/35">
            Gatherly is offered for reflection and connection; it is not medical, legal or financial advice. Planetary positions are computed as approximations in your browser.
          </p>
        </div>
      </footer>

      {/* Detail modal */}
      {detail && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={detail.title}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDetail(null)} />
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="relative w-full max-w-lg rounded-[26px] bg-white p-6 shadow-2xl"
          >
            <button type="button" aria-label="Close details" onClick={() => setDetail(null)} className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-[#f1f7ef] text-slate-500 hover:text-[#1e2f23]">
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-display pr-10 text-xl font-extrabold text-[#1e2f23]">{detail.title}</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{detail.body}</p>
            <div className="mt-6 flex gap-2">
              <button type="button" onClick={() => { setDetail(null); showToast(detail.cta ? `${detail.cta} — saved to your pass list` : "Saved"); }} className="rounded-full px-5 py-2.5 text-xs font-bold text-white shadow-sm transition" style={{ background: accent }}>
                {detail.cta || "Save"}
              </button>
              <button type="button" onClick={() => setDetail(null)} className="rounded-full border border-[#dcecd8] px-5 py-2.5 text-xs font-bold text-[#2c6e24] transition hover:bg-[#e9f5e6]">
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[95] -translate-x-1/2" role="status">
          <div className="flex items-center gap-2 rounded-full bg-[#1e2f23] px-5 py-2.5 text-sm font-semibold text-lime-300 shadow-xl">
            <Check className="h-4 w-4" />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function ScheduleSection({
  items,
  saved,
  onToggleSave,
}: {
  items: MainScheduleItem[];
  saved: string[];
  onToggleSave: (id: string, title: string) => void;
}) {
  const tracks = useMemo(
    () => ["All", ...Array.from(new Set(items.map((i) => i.track)))],
    [items],
  );
  const [track, setTrack] = useState("All");
  const visible = track === "All" ? items : items.filter((i) => i.track === track);
  return (
    <section id="schedule" className="bg-white px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="reveal-item mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-[#429937]">Schedule</p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#1e2f23] sm:text-4xl">
              The day, <span className="text-[#429937]">hour by hour</span>
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {tracks.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTrack(t)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-bold transition",
                  track === t ? "bg-[#429937] text-white shadow-sm" : "bg-[#eef5ec] text-[#37523a] hover:bg-[#dcecd8]",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-2.5">
          {visible.map((item, i) => (
            <article
              key={item.id}
              className="schedule-row reveal-item flex flex-wrap items-center gap-4 rounded-[22px] border border-[#e2eee0] bg-[#fdfefb] px-5 py-4 shadow-sm"
              style={{ transitionDelay: `${i * 50}ms` }}
            >
              <span className="w-24 shrink-0 font-mono text-[13px] font-bold text-[#2c6e24]">{item.time}</span>
              <span className="rounded-full bg-[#e9f5e6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#2c6e24]">
                {item.track}
              </span>
              <div className="min-w-[200px] flex-1">
                <h3 className="font-display text-[15px] font-bold text-[#1e2f23]">{item.title}</h3>
                <p className="text-[12px] text-slate-500">{item.speaker} · {item.location}</p>
              </div>
              <button
                type="button"
                onClick={() => onToggleSave(item.id, item.title)}
                aria-label={saved.includes(item.id) ? `Remove ${item.title} from pass` : `Save ${item.title} to pass`}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition",
                  saved.includes(item.id)
                    ? "bg-[#429937] text-white shadow-sm"
                    : "border border-[#cfe3c9] bg-white text-[#2c6e24] hover:bg-[#e9f5e6]",
                )}
              >
                <Bookmark className={cn("h-3.5 w-3.5", saved.includes(item.id) && "fill-white")} />
                {saved.includes(item.id) ? "Saved" : "Save"}
              </button>
            </article>
          ))}
          {!visible.length && (
            <p className="py-10 text-center text-sm text-slate-400">Nothing scheduled in this track yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}

const PIN_POSITIONS = [
  { x: 18, y: 30 },
  { x: 66, y: 18 },
  { x: 44, y: 58 },
  { x: 80, y: 64 },
  { x: 28, y: 80 },
  { x: 58, y: 84 },
];

function VenueSection({
  venues,
  onDetail,
  showToast,
}: {
  venues: typeof DEFAULT_VENUES;
  onDetail: (v: (typeof DEFAULT_VENUES)[number]) => void;
  showToast: (text: string) => void;
}) {
  const [mode, setMode] = useState<"cards" | "map">("cards");
  const [zone, setZone] = useState("All zones");
  const [activePin, setActivePin] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [savedVenues, setSavedVenues] = useState<string[]>([]);
  const zones = useMemo(() => ["All zones", ...Array.from(new Set(venues.map((v) => v.zone)))], [venues]);
  const visible = zone === "All zones" ? venues : venues.filter((v) => v.zone === zone);
  const active = venues[activePin] || venues[0];

  return (
    <section id="venue" className="bg-[#f1f7ef] px-4 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="reveal-item mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.22em] text-[#429937]">Venue explorer</p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#1e2f23] sm:text-4xl">
              Wander the <span className="text-[#429937]">whole campus</span>
            </h2>
          </div>
          <div className="mode-pill-track" data-mode={mode === "map" ? "theme" : "cards"} role="tablist" aria-label="Venue view mode">
            <span className="mode-pill-thumb" aria-hidden />
            <button type="button" role="tab" aria-selected={mode === "cards"} onClick={() => setMode("cards")} className={cn("relative z-10 rounded-full px-5 py-2 text-xs font-bold transition-colors", mode === "cards" ? "text-white" : "text-[#37523a]")}>
              Cards
            </button>
            <button type="button" role="tab" aria-selected={mode === "map"} onClick={() => setMode("map")} className={cn("relative z-10 rounded-full px-5 py-2 text-xs font-bold transition-colors", mode === "map" ? "text-white" : "text-[#37523a]")}>
              Map
            </button>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-1.5">
          {zones.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZone(z)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-bold transition",
                zone === z ? "bg-[#1e2f23] text-white shadow-sm" : "bg-white text-[#37523a] shadow-sm hover:bg-[#e9f5e6]",
              )}
            >
              {z}
            </button>
          ))}
        </div>

        {mode === "cards" ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((venue, i) => (
              <article key={venue.id} className="tilt-card reveal-item overflow-hidden rounded-[26px] border border-[#dcecd8] bg-white shadow-sm" style={{ transitionDelay: `${i * 50}ms` }}>
                <div className="card-glare" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={venue.image} alt={venue.name} className="h-44 w-full object-cover" />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#e9f5e6] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#2c6e24]">
                      {venue.theme}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">{venue.time}</span>
                  </div>
                  <h3 className="font-display float-z mt-2 text-lg font-bold text-[#1e2f23]">{venue.name}</h3>
                  <p className="mt-1 flex items-center gap-1 text-[12px] text-slate-500">
                    <MapPin className="h-3.5 w-3.5" /> {venue.zone} · {venue.capacity}
                  </p>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-slate-600">{venue.desc}</p>
                  <div className="mt-4 flex gap-2">
                    <button type="button" onClick={() => onDetail(venue)} className="rounded-full bg-[#1e2f23] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#429937]">
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const saved = savedVenues.includes(venue.id);
                        setSavedVenues((prev) => (saved ? prev.filter((id) => id !== venue.id) : [...prev, venue.id]));
                        showToast(saved ? `${venue.name} removed from your list` : `${venue.name} saved to your list`);
                      }}
                      className={cn(
                        "rounded-full px-4 py-2 text-xs font-bold transition",
                        savedVenues.includes(venue.id) ? "bg-[#429937] text-white" : "border border-[#cfe3c9] bg-white text-[#2c6e24] hover:bg-[#e9f5e6]",
                      )}
                    >
                      {savedVenues.includes(venue.id) ? "Saved" : "Save spot"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="reveal-item relative overflow-hidden rounded-[28px] border border-[#dcecd8] shadow-sm" style={{ background: "linear-gradient(150deg,#e9f5e6,#fdf6ec 60%,#e6f0fb)", height: 380 }}>
            <div style={{ transform: `scale(${zoom})`, transformOrigin: "center", transition: "transform .4s cubic-bezier(.22,1,.36,1)", position: "absolute", inset: 0 }}>
              {venues.map((venue, i) => {
                const pos = PIN_POSITIONS[i % PIN_POSITIONS.length];
                return (
                  <button
                    key={venue.id}
                    type="button"
                    aria-label={`Show ${venue.name}`}
                    onClick={() => setActivePin(i)}
                    className="group absolute z-10"
                    style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  >
                    <span className={cn("flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white shadow-lg transition-transform group-hover:scale-110", activePin === i ? "bg-[#429937] text-white" : "bg-white text-[#2c6e24]")}>
                      <MapPin className="h-4 w-4" />
                    </span>
                  </button>
                );
              })}
              <svg className="absolute inset-0 h-full w-full opacity-40" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
                <path d="M18 30 C 40 20, 60 50, 80 64 M44 58 C 50 70, 60 80, 80 64 M18 30 C 30 55, 35 70, 58 84" fill="none" stroke="#429937" strokeWidth="0.6" strokeDasharray="2 2" />
              </svg>
            </div>
            {active && (
              <div className="absolute bottom-4 left-4 right-4 z-20 max-w-sm rounded-[22px] border border-white bg-white/95 p-4 shadow-xl backdrop-blur sm:left-6 sm:right-auto sm:w-[340px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#429937]">{active.zone} · {active.theme}</p>
                <h3 className="font-display mt-1 text-base font-bold text-[#1e2f23]">{active.name}</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-slate-600">{active.desc}</p>
                <p className="mt-2 text-[11px] font-semibold text-slate-400">{active.time} · {active.capacity}</p>
              </div>
            )}
            <div className="absolute right-4 top-4 z-20 flex flex-col gap-1.5">
              <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))} className="grid h-9 w-9 place-items-center rounded-full bg-white shadow transition hover:bg-[#e9f5e6]">
                <Plus className="h-4 w-4" />
              </button>
              <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.8, z - 0.2))} className="grid h-9 w-9 place-items-center rounded-full bg-white shadow transition hover:bg-[#e9f5e6]">
                <Minus className="h-4 w-4" />
              </button>
              <button type="button" aria-label="Recenter map" onClick={() => { setZoom(1); setActivePin(0); }} className="grid h-9 w-9 place-items-center rounded-full bg-white shadow transition hover:bg-[#e9f5e6]">
                <LocateFixed className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
