"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Link2,
  Maximize2,
  Minimize2,
  Monitor,
  Plus,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Type,
} from "lucide-react";
import type { EventItem, PageSection, SectionType } from "@/lib/types";
import { usePlatform } from "@/lib/store";
import { Input, Select, Switch, Textarea } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/overlays";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button as DsButton } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/feedback";
import {
  InspectorField,
  InspectorSection,
  Segmented,
  SliderRow,
  ToggleRow,
} from "@/components/ui/inspector";
import { cn } from "@/lib/utils";
import { isTemplateSection } from "@/lib/types";
import { TemplateSection } from "@/components/features/template-sections";
import { TemplateEditor } from "@/features/events/template-editor";
import { AutoLandingSheet } from "@/features/events/auto-landing-sheet";
import { TemplateLibrarySheet } from "@/components/features/template-library-sheet";
import { buildTemplateSections } from "@/lib/landing-ai";

const sectionTypes: { type: SectionType; label: string }[] = [
  { type: "main", label: "Main landing page (full template)" },
  { type: "about", label: "About the event" },
  { type: "schedule", label: "Event schedule" },
  { type: "speakers", label: "Speakers / guests" },
  { type: "sponsors", label: "Sponsors" },
  { type: "venue", label: "Venue details" },
  { type: "faq", label: "FAQs" },
  { type: "contact", label: "Contact information" },
  { type: "hero", label: "Template · Sky hero" },
  { type: "engine", label: "Template · Engine" },
  { type: "bento", label: "Template · Bento cards" },
  { type: "features", label: "Template · Feature cards" },
  { type: "showcase", label: "Template · Showcase rail" },
  { type: "stack", label: "Template · Stack rows" },
  { type: "rituals", label: "Template · Rituals" },
  { type: "sky", label: "Template · Sky grid" },
  { type: "steps", label: "Template · Steps" },
  { type: "cta", label: "Template · CTA band" },
  { type: "ask", label: "Template · Giant ASK closer" },
];

const palettes = [
  "#2f6f6d",
  "#e2a83c",
  "#6f56d9",
  "#287b59",
  "#b45d3c",
  "#28638f",
  "#23232a",
];

export function LandingBuilder({ event }: { event: EventItem }) {
  const { updateEvent } = usePlatform();
  const toast = useToast();
  const [sections, setSections] = useState(event.sections);
  const [activeId, setActiveId] = useState(event.sections[0]?.id || "");
  const [addOpen, setAddOpen] = useState(false);
  const [assetTab, setAssetTab] = useState("Layer");
  const [inspectorTab, setInspectorTab] = useState("STYLE");
  const [style, setStyle] = useState({
    padding: 32,
    gap: 12,
    radius: 16,
    width: 880,
  });
  const [color, setColor] = useState(event.theme.color);
  const [saved, setSaved] = useState(true);
  const [focus, setFocus] = useState(false);
  const [device, setDevice] = useState<"Desktop" | "Tablet" | "Mobile">(
    "Desktop",
  );
  const [dragId, setDragId] = useState<string | null>(null);
  const [mediaOpen, setMediaOpen] = useState(false);

  useEffect(() => {
    if (saved) return;
    const timer = window.setTimeout(() => setSaved(true), 900);
    return () => window.clearTimeout(timer);
  }, [saved, sections]);

  const active = sections.find((s) => s.id === activeId) || sections[0];
  const progress = useMemo(() => {
    if (!sections.length) return 0;
    return Math.round(
      (sections.filter((s) => s.visible).length / sections.length) * 100,
    );
  }, [sections]);

  function commit(next: PageSection[]) {
    setSections(next);
    updateEvent(event.id, { sections: next });
    setSaved(true);
  }
  function updateActive(patch: Partial<PageSection>) {
    if (!active) return;
    setSaved(false);
    const next = sections.map((s) =>
      s.id === active.id ? { ...s, ...patch } : s,
    );
    setSections(next);
    updateEvent(event.id, { sections: next });
  }
  function add(type: SectionType, label: string) {
    const section: PageSection = {
      id: `sec_${Date.now()}`,
      type,
      title: label,
      content: `Tell your participants more about ${label.toLowerCase()}.`,
      visible: true,
      position: sections.length,
    };
    commit([...sections, section]);
    setActiveId(section.id);
    setAddOpen(false);
    toast("Section added");
  }
  function move(id: string, direction: number) {
    const index = sections.findIndex((s) => s.id === id);
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next.map((s, i) => ({ ...s, position: i })));
  }
  function duplicate(section: PageSection) {
    const copy: PageSection = {
      ...section,
      id: `sec_${Date.now()}`,
      title: `${section.title} copy`,
      position: sections.length,
    };
    commit([...sections, copy]);
    setActiveId(copy.id);
    toast("Section duplicated");
  }
  function reorderSections(fromId: string, toId: string) {
    if (fromId === toId) return;
    const from = sections.findIndex((s) => s.id === fromId);
    const to = sections.findIndex((s) => s.id === toId);
    if (from < 0 || to < 0) return;
    const next = [...sections];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    commit(next.map((s, i) => ({ ...s, position: i })));
  }
  const deviceWidth =
    device === "Desktop"
      ? style.width
      : device === "Tablet"
        ? Math.min(style.width, 600)
        : Math.min(style.width, 380);
  const [autoOpen, setAutoOpen] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);
  const tplHero = sections[0]?.type === "hero" && sections[0]?.visible;
  const hasTpl = sections.some((s) => isTemplateSection(s.type));
  function applyAuto(generated: PageSection[], mode: "append" | "replace") {
    if (mode === "replace") {
      commit(generated);
      if (generated[0]) setActiveId(generated[0].id);
    } else {
      const shifted = generated.map((sec, i) => ({ ...sec, position: sections.length + i }));
      commit([...sections, ...shifted]);
      if (shifted[0]) setActiveId(shifted[0].id);
    }
    toast(mode === "replace" ? "Landing page rebuilt from template" : "Template sections added");
  }
  function quickAddTemplate(type: PageSection["type"]) {
    const gen = buildTemplateSections(event, "", "cosmic").find((s) => s.type === type);
    if (!gen) return;
    const copy = { ...gen, id: `sec_${Date.now()}`, position: sections.length };
    commit([...sections, copy]);
    setActiveId(copy.id);
    toast("Template section added — edit it in the inspector");
  }
  function setTheme(next: Partial<EventItem["theme"]>) {
    updateEvent(event.id, { theme: { ...event.theme, ...next } });
    setSaved(false);
  }

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-[var(--line-soft)] bg-white">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line-soft)] px-4 py-3 text-[13px]">
          <Link href={`/events/${event.id}`} className="text-[var(--muted)]">
            ←
          </Link>
          <span className="text-[var(--muted)]">Landing page</span>
          <span className="text-[var(--muted)]">/</span>
          <b>{event.name}</b>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={async () => { try { await navigator.clipboard.writeText(`${window.location.origin}/e/${event.slug}`); toast("Share link copied"); } catch { toast("Copy the link from the address bar", "error"); } }}
              aria-label="Share page"
              className="grid size-8 place-items-center rounded-lg border border-[var(--line)]"
            >
              <Share2 className="size-3.5" />
            </button>
            <motion.button
              whileTap={{ scale: 0.92 }}
              aria-label={focus ? "Exit focus mode" : "Focus mode"}
              onClick={() => setFocus((value) => !value)}
              className="grid size-8 place-items-center rounded-lg border border-[var(--line)]"
            >
              {focus ? (
                <Minimize2 className="size-3.5" />
              ) : (
                <Maximize2 className="size-3.5" />
              )}
            </motion.button>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setTplOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 py-1.5 text-[12px] font-medium transition hover:border-[var(--teal)]"
            >
              <LayoutTemplate className="size-3.5" /> Templates
            </motion.button>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setAutoOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--lime)] px-3.5 py-2 text-[12px] font-semibold text-[#1b1b1b] transition hover:brightness-[1.04]"
            >
              <Sparkles className="size-3.5" /> Auto-build page
            </motion.button>
            <Link href={`/e/${event.slug}`} target="_blank">
              <button className="rounded-lg border border-[var(--line)] px-3.5 py-2 text-[12px] font-semibold">
                Preview page
              </button>
            </Link>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                updateEvent(event.id, { status: "PUBLISHED", registrationOpen: true });
                toast("Landing page published");
              }}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--ink-900)] px-3.5 py-2 text-[12px] font-semibold text-white"
            >
              {event.status === "PUBLISHED" ? (
                <Check className="size-3.5" />
              ) : (
                <Share2 className="size-3.5" />
              )}
              {event.status === "PUBLISHED" ? "Published" : "Publish"}
            </motion.button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-2.5 text-[11.5px] text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-[#7cc4bd]" />
            {event.status === "PUBLISHED" ? "Published" : "Draft"}
          </span>
          <span>{event.sections.length} sections</span>
          <span>{sections.filter((s) => s.visible).length} visible</span>
          {hasTpl && (
            <span className="rounded-full bg-[var(--lime)] px-2.5 py-0.5 text-[10px] font-medium text-[#1b1b1b]">
              Cosmic template active
            </span>
          )}
          <span className="truncate">
            {device} · {deviceWidth}px · <span className="text-[#245957]">/e/{event.slug}</span>
          </span>
          <span className="ml-auto font-mono text-[9.5px] uppercase tracking-[.14em]">
            {progress}% complete
          </span>
        </div>
      </div>

      {!hasTpl && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[rgba(185,203,85,.5)] bg-[var(--lime-soft)] px-4 py-3">
          <img src="/landing-template/assets/cloud-9.webp" alt="" className="h-10 w-16 rounded-lg object-cover" />
          <div className="min-w-[220px] flex-1">
            <b className="block text-[13px] font-medium">This page uses the classic layout</b>
            <span className="text-[11px] text-[var(--muted)]">
              Switch to your Cosmic Council template — sunrise hero, bento cards and glass sections. Every word stays editable.
            </span>
          </div>
          <button
            onClick={() => applyAuto(buildTemplateSections(event, "", "cosmic"), "replace")}
            className="ds-btn-dark"
          >
            <Sparkles className="size-3.5" /> Use Cosmic template
          </button>
          <button
            onClick={() => applyAuto(buildTemplateSections(event, "", "cosmic"), "append")}
            className="ds-btn-light"
          >
            Add template sections
          </button>
        </div>
      )}

      <div
        className={cn(
          "grid items-stretch gap-3",
          !focus && "xl:grid-cols-[252px_minmax(0,1fr)_356px]",
        )}
      >
        {!focus && (
        <aside className="overflow-hidden rounded-2xl border border-[var(--line-soft)] bg-white">
          <div className="p-2.5">
            <div className="flex gap-1 rounded-full bg-[#f0eeea] p-1">
              {["Layer", "Assets", "Media"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setAssetTab(tab)}
                  className={cn(
                    "flex-1 rounded-full px-2 py-1.5 text-[10.5px] font-medium transition",
                    assetTab === tab
                      ? "bg-white font-semibold shadow-sm"
                      : "text-[var(--muted)]",
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {assetTab === "Layer" ? (
            <>
              <div className="flex items-center justify-between border-t border-[var(--line-soft)] px-3.5 py-2.5 text-[11.5px]">
                <span className="flex items-center gap-2">
                  <Layers className="size-3.5 text-[var(--teal)]" /> Pages
                </span>
                <ChevronDown className="size-3 text-[var(--muted)]" />
              </div>
              <div className="px-2.5 pb-2 text-[12px]">
                <div className="flex items-center gap-2 rounded-md bg-[#f7f6f3] px-2 py-1.5 font-medium">
                  <Globe className="size-3.5 text-[var(--teal)]" />
                  Landing page
                  <span className="ml-auto text-[10px] text-[var(--muted)]">
                    {sections.length}
                  </span>
                </div>
              </div>

                <p className="mb-1.5 mt-3 px-1 font-mono text-[9px] uppercase tracking-[.16em] text-[var(--muted)]">
                  Cosmic template blocks
                </p>
                <div className="flex flex-wrap gap-1.5 px-1">
                  {([
                    ["hero", "Sky hero"],
                    ["engine", "Engine"],
                    ["bento", "Bento"],
                    ["features", "Features"],
                    ["showcase", "Showcase"],
                    ["stack", "Stack"],
                    ["rituals", "Rituals"],
                    ["sky", "Sky grid"],
                    ["steps", "Steps"],
                    ["cta", "CTA band"],
                    ["ask", "ASK closer"],
                  ] as const).map(([type, label]) => (
                    <button
                      key={type}
                      onClick={() => quickAddTemplate(type)}
                      className="rounded-full bg-[#111111] px-2.5 py-1 text-[10px] font-medium text-white transition hover:brightness-150"
                    >
                      + {label}
                    </button>
                  ))}
                </div>
              <div className="max-h-[560px] overflow-auto px-2.5 pb-3">
                <div className="mb-1 flex items-center gap-1.5 px-1 py-1 text-[10px] font-medium text-[var(--muted)]">
                  <ChevronDown className="size-3" /> Layers
                </div>
                {sections.map((section, index) => (
                  <motion.div
                    key={section.id}
                    layout
                    draggable
                    onDragStart={() => setDragId(section.id)}
                    onDragEnd={() => setDragId(null)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => {
                      if (dragId) reorderSections(dragId, section.id);
                      setDragId(null);
                    }}
                    className={cn(dragId === section.id && "opacity-40")}
                  >
                    <div>
                    <button
                      onClick={() => setActiveId(section.id)}
                      className={cn(
                        "group flex w-full items-center gap-1.5 rounded px-1.5 py-1.5 text-left text-[11.5px] transition",
                        active?.id === section.id
                          ? "bg-[#f2f5f5] font-medium"
                          : "hover:bg-[#f7f6f3]",
                      )}
                    >
                      <GripVertical className="size-3 shrink-0 cursor-grab text-[var(--muted)]" />
                      <span
                        className="grid size-4 shrink-0 place-items-center rounded-[4px] text-[8px] font-bold text-white"
                        style={{ background: color }}
                      >
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {section.title}
                      </span>
                      <span className="flex items-center gap-0.5">
                        <span
                          role="button"
                          tabIndex={0}
                          aria-label="Toggle visibility"
                          onClick={(e) => {
                            e.stopPropagation();
                            commit(
                              sections.map((s) =>
                                s.id === section.id
                                  ? { ...s, visible: !section.visible }
                                  : s,
                              ),
                            );
                          }}
                          className="grid size-5 place-items-center text-[var(--muted)]"
                        >
                          {section.visible ? (
                            <Eye className="size-3" />
                          ) : (
                            <EyeOff className="size-3" />
                          )}
                        </span>
                      </span>
                    </button>
                    <div className="ml-6 border-l border-[var(--line-soft)] pl-2">
                      {[
                        ["Heading", Type],
                        ["Description", ImageIcon],
                        ["Button", Link2],
                      ].map(([label, Icon]) => {
                        const I = Icon as typeof Type;
                        return (
                          <button
                            key={String(label)}
                            onClick={() => setActiveId(section.id)}
                            className="flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[10.5px] text-[var(--muted)] hover:bg-[#f7f6f3]"
                          >
                            <I className="size-2.5 text-[var(--teal)]" />
                            {String(label)}
                          </button>
                        );
                      })}
                    </div>
                    </div>
                  </motion.div>
                ))}
                <button
                  onClick={() => setAddOpen(true)}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--line-strong)] py-2 text-[11px] font-medium text-[var(--muted)] hover:border-[var(--teal)] hover:text-[var(--teal)]"
                >
                  <Plus className="size-3.5" /> Add section
                </button>
                <p className="mt-2.5 px-1 text-[9.5px] leading-relaxed text-[var(--muted)]">
                  Drag layers to reorder. Click a layer or a canvas block to
                  edit it.
                </p>
              </div>
            </>
          ) : (
            <div className="px-4 py-10 text-center">
              <ImageIcon className="mx-auto size-6 text-[var(--muted)]" />
              <p className="mt-2 text-[12px] font-medium">
                {assetTab === "Assets" ? "No assets yet" : "Media library"}
              </p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--muted)]">
                {assetTab === "Assets"
                  ? "Uploads for this page will appear here."
                  : "Drop images or video to use on the page."}
              </p>
              <button
                onClick={() => setMediaOpen(true)}
                className="mt-3 rounded-full border border-[var(--line)] px-3 py-1.5 text-[11px] transition hover:border-[var(--teal)]"
              >
                Upload
              </button>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {[0, 1, 2].map((i) => (
                  <button
                    key={i}
                    onClick={() => { updateEvent(event.id, { banner: i }); toast("Banner updated"); }}
                    className={cn("h-12 rounded-lg transition", event.banner % 3 === i ? "ring-2 ring-[var(--teal)] ring-offset-1" : "hover:opacity-85")}
                    style={{ background: ["linear-gradient(135deg,#23232a,#2f6f6d)","linear-gradient(135deg,#23232a,#8a6420)","linear-gradient(135deg,#23232a,#4b3a6b)"][i] }}
                    aria-label={`Banner style ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          )}
        </aside>
        )}

        <section className="flex min-h-[720px] flex-col overflow-hidden rounded-2xl border border-[var(--line-soft)] bg-white">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--line-soft)] bg-[#f2f0ed] px-3 py-2">
            <div className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-[#ec6a5e]" />
              <span className="size-2.5 rounded-full bg-[#f4bf4f]" />
              <span className="size-2.5 rounded-full bg-[#61c554]" />
              <span className="ml-2 flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1 text-[11px] shadow-sm">
                <Globe className="size-3 text-[var(--teal)]" /> gatherly.page
              </span>
            </div>
            <span className="font-mono text-[9.5px] uppercase tracking-[.14em] text-[var(--muted)]">
              {event.status === "PUBLISHED" ? "Live" : "Preview"}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-soft)] px-3 py-2">
            <span className="flex items-center gap-1.5 rounded-full bg-[#f4f3f1] px-3 py-1.5 text-[11.5px]">
              <Monitor className="size-3.5" /> {device}
            </span>
            <div className="flex items-center gap-1 rounded-full bg-[#f4f3f1] p-1">
              {(
                [
                  ["Desktop", 1440],
                  ["Tablet", 834],
                  ["Mobile", 390],
                ] as const
              ).map(([label, width]) => (
                <button
                  key={label}
                  onClick={() => setDevice(label)}
                  className={cn(
                    "relative rounded-full px-2.5 py-1 text-[10.5px] transition-colors",
                    device === label
                      ? "font-semibold text-[var(--foreground)]"
                      : "text-[var(--muted)] hover:text-[var(--foreground)]",
                  )}
                >
                  {device === label && (
                    <motion.span
                      layoutId="landing-device"
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative z-10">
                    {label} · {width}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="dotbg flex-1 overflow-auto p-4 sm:p-6">
            <motion.div
              animate={{ maxWidth: deviceWidth }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto overflow-hidden rounded-xl bg-white shadow-[0_8px_30px_-12px_rgba(35,35,42,.3)]"
              style={{ maxWidth: deviceWidth }}
            >
              {!tplHero && (
              <button
                onClick={() => setActiveId("hero")}
                className={cn(
                  "block w-full text-left transition",
                  activeId === "hero" && "ring-2 ring-[var(--amber)] ring-offset-2",
                )}
                style={{
                  background: "linear-gradient(135deg,#23232a,#2a3a39)",
                  color: "#f8f7f3",
                  padding: style.padding,
                  borderTopLeftRadius: style.radius,
                  borderTopRightRadius: style.radius,
                }}
              >
                <span className="font-mono text-[9px] uppercase tracking-[.2em] text-white/50">
                  {event.category} · {event.date}
                </span>
                <span className="mt-2 block text-[26px] font-extrabold leading-[1.05] tracking-[-.03em]">
                  {event.name}
                </span>
                <span className="mt-2 block max-w-lg text-[10.5px] leading-relaxed text-white/55">
                  {event.description}
                </span>
                <span
                  className="mt-3 inline-flex rounded-full px-3 py-1.5 text-[10px] font-semibold text-[#23232a]"
                  style={{ background: color }}
                >
                  Register now
                </span>
              </button>
              )}

              <div
                className="bg-white"
                style={{ padding: style.padding, display: "grid", gap: style.gap }}
              >
                {sections.map((section, index) => isTemplateSection(section.type) ? (
                  <motion.div
                    key={section.id}
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.3), ease: [0.22, 1, 0.36, 1] }}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveId(section.id)}
                    onKeyDown={(e) => { if (e.key === "Enter") setActiveId(section.id); }}
                    className={cn(
                      "cursor-pointer overflow-hidden rounded-[20px] border text-left transition",
                      section.visible ? "opacity-100" : "opacity-45",
                      active?.id === section.id ? "border-[var(--amber)] ring-2 ring-[rgba(226,168,60,.25)]" : "border-[var(--line-soft)]",
                    )}
                  >
                    <div className="tpl-root pointer-events-none">
                      <TemplateSection section={section} event={event} interactive={false} />
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={section.id}
                    id={section.id}
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.35,
                      delay: Math.min(index * 0.05, 0.3),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -1 }}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveId(section.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") setActiveId(section.id);
                    }}
                    className={cn(
                      "cursor-pointer border text-left transition",
                      section.visible ? "opacity-100" : "opacity-45",
                      active?.id === section.id
                        ? "border-[var(--amber)] ring-2 ring-[rgba(226,168,60,.2)]"
                        : "border-[var(--line-soft)] hover:border-[var(--line)]",
                    )}
                    style={{
                      borderRadius: style.radius,
                      padding: Math.max(14, style.padding * 0.6),
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[8.5px] uppercase tracking-[.18em] text-[var(--muted)]">
                        {String(index + 1).padStart(2, "0")} · {section.type}
                      </span>
                      {!section.visible && (
                        <span className="rounded-full bg-[#f0eeea] px-2 py-0.5 text-[8.5px] text-[var(--muted)]">
                          Hidden
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-[17px] font-bold tracking-[-.02em]">
                      {section.title}
                    </h3>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-[var(--muted)]">
                      {section.content}
                    </p>
                    {section.type === "schedule" && (
                      <div className="mt-2.5 grid gap-1.5 sm:grid-cols-3">
                        {[
                          ["09:00", "Doors & coffee"],
                          ["10:00", "Opening keynote"],
                          ["16:30", "Closing circle"],
                        ].map(([time, label]) => (
                          <div
                            key={time}
                            className="rounded-lg border border-[var(--line-soft)] p-2"
                          >
                            <b className="text-[8.5px]" style={{ color }}>
                              {time}
                            </b>
                            <p className="mt-0.5 text-[9.5px] font-semibold">
                              {label}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                    {section.type === "speakers" && (
                      <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                        {["MC", "JW", "PR", "TM"].map((initials) => (
                          <div
                            key={initials}
                            className="grid aspect-square place-items-center rounded-md bg-[#f4f3f1] text-[10px] font-bold text-[#5b4a8a]"
                          >
                            {initials}
                          </div>
                        ))}
                      </div>
                    )}
                    {section.type === "sponsors" && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {["Northstar", "Fieldwork", "Common AI"].map((name) => (
                          <span
                            key={name}
                            className="rounded border border-[var(--line-soft)] px-2 py-1 text-[9px] text-[var(--muted)]"
                          >
                            {name}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))}

                <button
                  onClick={() => setAddOpen(true)}
                  className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--line-strong)] py-3 text-[11px] font-medium text-[var(--muted)] hover:border-[var(--teal)] hover:text-[var(--teal)]"
                >
                  <Plus className="size-3.5" /> Add a section to this page
                </button>
              </div>
            </motion.div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line-soft)] bg-white px-4 py-3">
            <span className="flex items-center gap-2 text-[11.5px] text-[var(--muted)]" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                {saved ? (
                  <motion.span
                    key="saved"
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    className="grid size-4 place-items-center rounded-full bg-[#dcf0ee] text-[var(--teal)]"
                  >
                    <Check className="size-2.5" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="saving"
                    initial={{ opacity: 0, scale: 0.7 }}
                    animate={{ opacity: 1, scale: 1, rotate: 360 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{
                      rotate: { duration: 0.9, repeat: Infinity, ease: "linear" },
                    }}
                    className="size-2 rounded-full bg-[#e2a83c]"
                  />
                )}
              </AnimatePresence>
              {saved ? "Autosaved" : "Saving…"}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setAddOpen(true)}
                className="rounded-lg border border-[var(--line)] px-3.5 py-2 text-[12px] font-semibold"
              >
                Add section
              </button>
              <button
                onClick={() => {
                  setSaved(true);
                  toast("Landing page saved");
                }}
                className="flex items-center gap-1.5 rounded-lg bg-[var(--teal)] px-4 py-2 text-[12px] font-semibold text-white"
              >
                <Save className="size-3.5" /> Save page
              </button>
            </div>
          </div>
        </section>

        {!focus && (
        <aside className="inspector space-y-3 rounded-2xl border border-[var(--line-soft)] p-3">
          <InspectorSection title="Page" defaultOpen>
            <Segmented
              options={["CONTENT", "STYLE"]}
              value={inspectorTab}
              onChange={setInspectorTab}
            />
            {inspectorTab === "CONTENT" ? (
              <div className="mt-4 space-y-3">
                <InspectorField label="Page title">
                  <Input
                    value={event.name}
                    onChange={(e) => {
                      updateEvent(event.id, { name: e.target.value });
                      setSaved(false);
                    }}
                    className="bg-white"
                  />
                </InspectorField>
                <InspectorField label="Intro copy">
                  <Textarea
                    rows={3}
                    value={event.description}
                    onChange={(e) => {
                      updateEvent(event.id, { description: e.target.value });
                      setSaved(false);
                    }}
                    className="bg-white"
                  />
                </InspectorField>
                <div className="rounded-xl bg-[rgba(47,111,109,.06)] p-3 text-[10.5px] leading-relaxed text-[var(--muted)]">
                  The hero uses your event name, category, date and description.
                </div>
              </div>
            ) : (
            <>
            <div className="mt-4 space-y-2">
              <SliderRow
                label="PADDING"
                min={16}
                max={64}
                value={style.padding}
                onChange={(padding) => setStyle((s) => ({ ...s, padding }))}
              />
              <SliderRow
                label="GAP"
                min={0}
                max={28}
                value={style.gap}
                onChange={(gap) => setStyle((s) => ({ ...s, gap }))}
              />
              <SliderRow
                label="RADIUS"
                min={0}
                max={26}
                value={style.radius}
                onChange={(radius) => setStyle((s) => ({ ...s, radius }))}
              />
              <SliderRow
                label="WIDTH"
                min={600}
                max={1000}
                step={10}
                value={style.width}
                onChange={(width) => setStyle((s) => ({ ...s, width }))}
              />
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl bg-[rgba(47,111,109,.06)] px-3 py-2 text-[10.5px] text-[var(--muted)]">
              <span>Visible sections</span>
              <b className="text-[var(--teal)]">
                {sections.filter((s) => s.visible).length} / {sections.length}
              </b>
            </div>
            </>
            )}
          </InspectorSection>

          <InspectorSection title="Section" defaultOpen>
            {active ? (
              <div className="space-y-3">
                {isTemplateSection(active.type) || active.type === "main" || ["schedule", "speakers", "sponsors", "faq"].includes(active.type) ? (
                  <TemplateEditor
                    section={active}
                    onChange={(content, title) =>
                      updateActive({
                        content,
                        ...(title ? { title } : {}),
                      })
                    }
                  />
                ) : (
                  <>
                    <InspectorField label="Heading">
                      <Input
                        value={active.title}
                        onChange={(e) => updateActive({ title: e.target.value })}
                        className="bg-white"
                      />
                    </InspectorField>
                    <InspectorField label="Copy">
                      <Textarea
                        rows={3}
                        value={active.content}
                        onChange={(e) => updateActive({ content: e.target.value })}
                        className="bg-white"
                      />
                    </InspectorField>
                  </>
                )}
                <ToggleRow
                  label="Visible on page"
                  description={`Section type · ${active.type}`}
                  checked={active.visible}
                  onChange={(visible) => updateActive({ visible })}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => move(active.id, -1)}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-white py-2 text-[11px]"
                  >
                    <ArrowUp className="size-3" /> Up
                  </button>
                  <button
                    onClick={() => move(active.id, 1)}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-white py-2 text-[11px]"
                  >
                    <ArrowDown className="size-3" /> Down
                  </button>
                </div>
                <motion.button
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => duplicate(active)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] bg-white py-2 text-[11px] font-medium"
                >
                  <Copy className="size-3" /> Duplicate section
                </motion.button>
                <button
                  onClick={() => {
                    commit(sections.filter((s) => s.id !== active.id));
                    toast("Section removed");
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#fbe9e5] py-2 text-[11px] font-medium text-[var(--danger)]"
                >
                  <Trash2 className="size-3" /> Remove section
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-[var(--muted)]">
                Select a section on the canvas or in the layer panel.
              </p>
            )}
          </InspectorSection>

          <InspectorSection title="Theme">
            <div className="space-y-3">
              <InspectorField label="Accent color">
                <div className="flex flex-wrap gap-1.5">
                  {palettes.map((value) => (
                    <button
                      key={value}
                      aria-label={value}
                      onClick={() => {
                        setColor(value);
                        setTheme({ color: value });
                      }}
                      className={cn(
                        "size-8 rounded-lg border-2 border-white shadow-[0_0_0_1px_var(--line)]",
                        color === value && "ring-2 ring-[var(--teal)]",
                      )}
                      style={{ background: value }}
                    />
                  ))}
                </div>
              </InspectorField>
              <InspectorField label="Typography">
                <Select
                  value={event.theme.font}
                  onChange={(e) =>
                    setTheme({
                      font: e.target.value as "editorial" | "modern",
                    })
                  }
                  className="w-full bg-white"
                >
                  <option value="editorial">Editorial · Bricolage</option>
                  <option value="modern">Modern · Sans</option>
                </Select>
              </InspectorField>
              <InspectorField label="Template">
                <Select
                  value={event.theme.template}
                  onChange={(e) =>
                    setTheme({
                      template: e.target.value as "editorial" | "minimal",
                    })
                  }
                  className="w-full bg-white"
                >
                  <option value="editorial">Editorial</option>
                  <option value="minimal">Minimal</option>
                </Select>
              </InspectorField>
            </div>
          </InspectorSection>

          <InspectorSection title="Publish">
            <div className="space-y-2">
              <ToggleRow
                label="Public page"
                description="Visible to everyone with the link"
                checked={event.status === "PUBLISHED"}
                onChange={(published) =>
                  updateEvent(event.id, {
                    status: published ? "PUBLISHED" : "DRAFT",
                    registrationOpen: published ? true : event.registrationOpen,
                  })
                }
              />
              <ToggleRow
                label="Accept registrations"
                description="Registration form is open"
                checked={event.registrationOpen}
                onChange={(registrationOpen) =>
                  updateEvent(event.id, { registrationOpen })
                }
              />
              <Link
                href={`/e/${event.slug}`}
                target="_blank"
                className="flex items-center justify-center gap-1.5 rounded-lg bg-[var(--ink-900)] py-2 text-[11.5px] font-semibold text-white"
              >
                <Sparkles className="size-3.5" /> Open live page
              </Link>
            </div>
          </InspectorSection>
        </aside>
        )}
      </div>

      <TemplateLibrarySheet
        kind="landing"
        open={tplOpen}
        onClose={() => setTplOpen(false)}
        getPayload={() => sections}
        onApply={(payload, mode) => {
          const incoming = payload as PageSection[];
          const mapped = incoming.map((sec, i) => ({
            ...sec,
            id: `sec_${Date.now()}_${i}`,
            position: mode === "append" ? sections.length + i : i,
          }));
          if (mode === "replace") {
            commit(mapped);
          } else {
            commit([...sections, ...mapped]);
          }
          if (mapped[0]) setActiveId(mapped[0].id);
          toast(`Landing template applied (${mapped.length} sections)`);
        }}
      />
      <AutoLandingSheet
        event={event}
        open={autoOpen}
        onClose={() => setAutoOpen(false)}
        onApply={applyAuto}
      />
      <BottomSheet
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        title="Choose event media"
        description="Pick a banner style for the event header."
        footer={
          <>
            <DsButton variant="ghost" onClick={() => setMediaOpen(false)}>Cancel</DsButton>
            <DsButton
              variant="dark"
              onClick={() => { setMediaOpen(false); toast("Banner style updated"); }}
            >
              Use selected image
            </DsButton>
          </>
        }
      >
        <p className="mb-2 mt-4 font-mono text-[9px] uppercase tracking-[.18em] text-[var(--muted)]">
          Banner styles
        </p>
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              onClick={() => updateEvent(event.id, { banner: i })}
              className={cn("h-20 rounded-xl border transition", event.banner % 3 === i ? "border-[var(--teal)] ring-2 ring-[var(--teal)]" : "border-transparent hover:opacity-85")}
              style={{ background: ["linear-gradient(135deg,#23232a,#2f6f6d)","linear-gradient(135deg,#23232a,#8a6420)","linear-gradient(135deg,#23232a,#4b3a6b)"][i] }}
              aria-label={`Banner style ${i + 1}`}
            />
          ))}
        </div>
      </BottomSheet>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add a page section"
        description="Choose a block to add to your event story."
      >
        {sectionTypes.map((item) => (
          <button
            key={item.type}
            onClick={() => add(item.type, item.label)}
            className="mb-2 flex w-full items-center gap-3 rounded-xl border border-[var(--line-soft)] p-3 text-left transition hover:border-[var(--teal)] hover:bg-[#faf9f7]"
          >
            <Plus className="size-4 text-[var(--teal)]" />
            <span className="flex-1 text-xs font-semibold">{item.label}</span>
            <span className="font-mono text-[9.5px] uppercase tracking-[.1em] text-[var(--muted)]">
              {item.type}
            </span>
          </button>
        ))}
      </Modal>
    </div>
  );
}
