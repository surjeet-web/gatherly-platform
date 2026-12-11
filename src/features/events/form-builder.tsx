"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Accessibility,
  Bold,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Briefcase,
  Copy,
  Check,
  Eye,
  FileUp,
  GripVertical,
  Hash,
  Italic,
  Link2,
  LayoutTemplate,
  List,
  Mail,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Phone,
  Plus,
  Sparkles,
  Star,
  Strikethrough,
  TextCursorInput,
  Trash2,
  Type,
  Underline,
  Utensils,
  Wand2,
} from "lucide-react";
import type { EventItem, FieldType, FormField } from "@/lib/types";
import { usePlatform } from "@/lib/store";
import { Button, Select, Switch } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/overlays";
import { FormRenderer, validateAnswers } from "@/components/features/form-renderer";
import { AutoFormSheet } from "@/components/features/auto-form-sheet";
import { TemplateLibrarySheet } from "@/components/features/template-library-sheet";
import {
  TEMPLATE_PACKS,
  generateFieldsFromPrompt,
  helpTextFor,
  tidyFields,
  type GeneratedField,
} from "@/lib/form-ai";
import { useToast } from "@/components/ui/feedback";
import {
  InspectorField,
  InspectorSection,
  Segmented,
  SliderRow,
  ToggleRow,
} from "@/components/ui/inspector";
import { cn, downloadFile } from "@/lib/utils";

const icons: Record<FieldType, React.ReactNode> = {
  SHORT: <Type className="size-4" />,
  LONG: <TextCursorInput className="size-4" />,
  EMAIL: <Mail className="size-4" />,
  PHONE: <Phone className="size-4" />,
  NUMBER: <Hash className="size-4" />,
  DROPDOWN: <ChevronDown className="size-4" />,
  RADIO: <CircleDot className="size-4" />,
  CHECKBOX: <CheckSquare className="size-4" />,
  DATE: <Calendar className="size-4" />,
  FILE: <FileUp className="size-4" />,
};
const types = Object.keys(icons) as FieldType[];
const typeLabel: Record<FieldType, string> = {
  SHORT: "Single line",
  LONG: "Long answer",
  EMAIL: "Email",
  PHONE: "Phone",
  NUMBER: "Number",
  DROPDOWN: "Dropdown",
  RADIO: "Single choice",
  CHECKBOX: "Checkboxes",
  DATE: "Date",
  FILE: "File upload",
};
const hasOptions = (type: FieldType) =>
  ["DROPDOWN", "RADIO", "CHECKBOX"].includes(type);

const SUGGESTIONS: {
  label: string;
  type: FieldType;
  options?: string[];
  icon: React.ReactNode;
}[] = [
  {
    label: "Company or university",
    type: "SHORT",
    icon: <Briefcase className="size-3.5" />,
  },
  {
    label: "Dietary requirements",
    type: "DROPDOWN",
    options: ["None", "Vegetarian", "Vegan", "Gluten-free"],
    icon: <Utensils className="size-3.5" />,
  },
  {
    label: "Accessibility needs",
    type: "LONG",
    icon: <Accessibility className="size-3.5" />,
  },
  {
    label: "How did you hear about us?",
    type: "DROPDOWN",
    options: ["Instagram", "A friend", "Newsletter", "Search"],
    icon: <Sparkles className="size-3.5" />,
  },
];

export function FormBuilder({ event }: { event: EventItem }) {
  const { updateEvent } = usePlatform();
  const toast = useToast();
  const [fields, setFields] = useState(event.fields);
  const [activeId, setActiveId] = useState(event.fields[0]?.id || "");
  const [mode, setMode] = useState<"form" | "elements">("form");
  const [inspectorTab, setInspectorTab] = useState("STYLE");
  const [optionsDraft, setOptionsDraft] = useState(
    event.fields[0]?.options.join("\n") || "",
  );
  const [style, setStyle] = useState({
    width: 100,
    radius: 10,
    gap: 14,
    fontSize: 13,
  });
  const [saved, setSaved] = useState(true);
  const [conditions, setConditions] = useState<
    { field: string; operator: "Equals" | "Does not equal" | "Is empty"; value: string }[]
  >([{ field: "", operator: "Equals", value: "" }]);
  const [dropActive, setDropActive] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const [tplOpen, setTplOpen] = useState(false);
  const [linking, setLinking] = useState(true);
  const [focus, setFocus] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewValues, setPreviewValues] = useState<
    Record<string, string | string[]>
  >({});
  const [previewErrors, setPreviewErrors] = useState<Record<string, string>>(
    {},
  );
  const [dragId, setDragId] = useState<string | null>(null);

  useEffect(() => {
    if (saved) return;
    const timer = window.setTimeout(() => setSaved(true), 900);
    return () => window.clearTimeout(timer);
  }, [saved, fields]);

  const active = fields.find((f) => f.id === activeId) || fields[0];

  function selectField(field: FormField) {
    setActiveId(field.id);
    setOptionsDraft(field.options.join("\n"));
    setConditions(
      field.conditions?.length
        ? field.conditions
        : [{ field: "", operator: "Equals", value: "" }],
    );
    setMode("form");
  }
  function applyConditions(
    next: { field: string; operator: "Equals" | "Does not equal" | "Is empty"; value: string }[],
  ) {
    setConditions(next);
    updateActive({ conditions: next.filter((c) => c.field) });
  }

  function commit(next: FormField[]) {
    setFields(next);
    updateEvent(event.id, { fields: next });
    setSaved(true);
  }
  function updateActive(patch: Partial<FormField>) {
    if (!active) return;
    setSaved(false);
    const next = fields.map((f) => (f.id === active.id ? { ...f, ...patch } : f));
    setFields(next);
    updateEvent(event.id, { fields: next });
  }
  function addField(
    type: FieldType = "SHORT",
    preset?: { label?: string; options?: string[] },
  ) {
    const field: FormField = {
      id: `fld_${Date.now()}`,
      label: preset?.label || `Untitled ${typeLabel[type].toLowerCase()}`,
      type,
      required: false,
      options: hasOptions(type)
        ? preset?.options || ["Option one", "Option two"]
        : [],
      position: fields.length,
    };
    commit([...fields, field]);
    setActiveId(field.id);
    setOptionsDraft(field.options.join("\n"));
    setMode("form");
    toast("Field added");
  }
  function removeField(id: string) {
    const next = fields.filter((f) => f.id !== id);
    commit(next);
    if (activeId === id) {
      setActiveId(next[0]?.id || "");
      setOptionsDraft(next[0]?.options.join("\n") || "");
    }
    toast("Field removed");
  }
  function duplicateField(id: string) {
    const source = fields.find((f) => f.id === id);
    if (!source) return;
    const copy = {
      ...source,
      id: `fld_${Date.now()}`,
      label: `${source.label} copy`,
      position: fields.length,
    };
    commit([...fields, copy]);
    setActiveId(copy.id);
    setOptionsDraft(copy.options.join("\n"));
    toast("Field duplicated");
  }
  function applyGenerated(generated: GeneratedField[], mode: "append" | "replace") {
    const mapped: FormField[] = generated.map((g, i) => ({
      id: `fld_${Date.now()}_${g.key}`,
      label: g.label,
      type: g.type,
      required: g.required,
      options: g.options,
      placeholder: g.placeholder,
      helpText: g.helpText,
      width: g.width,
      position: i,
    }));
    const next = mode === "replace" ? mapped : [...fields, ...mapped.map((f, i) => ({ ...f, position: fields.length + i }))];
    commit(next);
    if (mapped[0]) selectField(next.find((f) => f.id === mapped[0].id) || mapped[0]);
    toast(mode === "replace" ? `Form rebuilt with ${mapped.length} fields` : `Added ${mapped.length} fields`);
  }
  function tidyForm() {
    commit(tidyFields(fields));
    toast("Form tidied — essentials first, widths set");
  }
  const requiredCount = useMemo(
    () => fields.filter((f) => f.required).length,
    [fields],
  );
  const completion = useMemo(() => {
    if (!fields.length) return 0;
    const ready = fields.filter(
      (f) =>
        f.label.trim().length > 2 &&
        (!hasOptions(f.type) || f.options.filter(Boolean).length > 0),
    ).length;
    return Math.round((ready / fields.length) * 100);
  }, [fields]);
  function reorderFields(fromId: string, toId: string) {
    if (fromId === toId) return;
    const from = fields.findIndex((f) => f.id === fromId);
    const to = fields.findIndex((f) => f.id === toId);
    if (from < 0 || to < 0) return;
    const next = [...fields];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    commit(next.map((f, i) => ({ ...f, position: i })));
    toast("Field order updated");
  }

  return (
    <div className="space-y-3">
      <h1 className="sr-only">Registration form — {event.name}</h1>
      <div className="rounded-2xl border border-[var(--line-soft)] bg-white">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--line-soft)] px-4 py-3 text-[13px]">
          <Link href={`/events/${event.id}`} className="text-[var(--muted)]">
            ←
          </Link>
          <span className="text-[var(--muted)]">Form Builder</span>
          <ChevronRight className="size-3.5 text-[var(--muted)]" />
          <b>Registration form</b>
          <div className="ml-auto flex gap-1.5">
            <button
              onClick={() => {
                const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
                const rows = fields.map((f) => `<tr><td style="padding:8px;border:1px solid #ddd">${esc(f.label)}</td><td style="padding:8px;border:1px solid #ddd">${esc(f.type)}</td><td style="padding:8px;border:1px solid #ddd">${f.required ? "Required" : "Optional"}</td></tr>`).join("");
                downloadFile(`<html><body style="font-family:sans-serif"><h1>${esc(event.name)} — registration form</h1><table style="border-collapse:collapse;width:100%">${rows}</table></body></html>`, `${esc(event.slug)}-form.html`, "text/html");
                toast("Form exported");
              }}
              className="rounded-lg border border-[var(--line)] px-3 py-1.5 text-[12px] transition hover:border-[var(--line-strong)]"
            >
              Export form
            </button>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => tidyForm()}
              className="flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-3 py-1.5 text-[12px] font-medium transition hover:border-[var(--teal)]"
            >
              <Wand2 className="size-3.5" /> Tidy form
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
              className="flex items-center gap-1.5 rounded-lg bg-[var(--lime)] px-3 py-1.5 text-[12px] font-semibold text-[#1b1b1b] transition hover:brightness-[1.04]"
            >
              <Sparkles className="size-3.5" /> Auto-build
            </motion.button>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setPreviewValues({});
                setPreviewErrors({});
                setPreviewOpen(true);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-[var(--ink-900)] px-3 py-1.5 text-[12px] font-semibold text-white"
            >
              <Eye className="size-3.5" /> Preview form
            </motion.button>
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
            <button
              aria-label="More options"
              className="grid size-8 place-items-center rounded-lg border border-[var(--line)]"
            >
              <MoreHorizontal className="size-3.5" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[var(--line-soft)] px-4 py-2.5 text-[11.5px] text-[var(--muted)]">
          <span className="flex items-center gap-1.5">
            Updated by
            <span className="grid size-5 place-items-center rounded-full bg-[#fbe9e5] text-[9px] text-[#991b1b]">
              A
            </span>
            <b className="text-[var(--foreground)]">Avery Morgan</b>
          </span>
          <span>
            Updated at <b className="text-[var(--foreground)]">Today</b>
          </span>
          <span className="flex items-center gap-1.5">
            Type
            <span className="rounded-full bg-[#e0e7ff] px-2 py-0.5 font-medium text-[#3730a3]">
              {event.category} form
            </span>
          </span>
          <span>
            ⏱ Time to complete <b className="text-[var(--foreground)]">2-4 min</b>
          </span>
          <span className="truncate text-[#245957]">
            /e/{event.slug}
          </span>
          <span className="ml-auto flex items-center gap-2">
            <span className="font-mono text-[9px] uppercase tracking-[.14em]">
              Ready
            </span>
            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-[#ecebe7]">
              <motion.span
                className="block h-full rounded-full bg-[var(--teal)]"
                animate={{ width: `${completion}%` }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
            <b className="font-mono text-[10px] text-[var(--foreground)]">
              {completion}%
            </b>
          </span>
        </div>

        <div className="flex gap-6 px-4 text-[12.5px]">
          <button
            onClick={() => setMode("elements")}
            className={cn(
              "relative py-2.5 transition",
              mode === "elements"
                ? "font-semibold text-[var(--foreground)]"
                : "text-[var(--muted)]",
            )}
          >
            Elements
            {mode === "elements" && (
              <motion.span
                layoutId="form-builder-tab"
                className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[var(--ink-900)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
          </button>
          <button
            onClick={() => setMode("form")}
            className={cn(
              "relative py-2.5 transition",
              mode === "form"
                ? "font-semibold text-[var(--foreground)]"
                : "text-[var(--muted)]",
            )}
          >
            My form
            {mode === "form" && (
              <motion.span
                layoutId="form-builder-tab"
                className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[var(--ink-900)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
          </button>
        </div>
      </div>

      <div
        className={cn(
          "grid items-start gap-3",
          !focus && "xl:grid-cols-[224px_minmax(0,1fr)_356px]",
        )}
      >
        {!focus && (
        <aside className="overflow-hidden rounded-2xl border border-[var(--line-soft)] bg-[#faf9f7]">
          <div className="flex items-center justify-between px-3.5 pb-2 pt-3.5">
            <span className="font-mono text-[9.5px] uppercase tracking-[.16em] text-[var(--muted)]">
              Page 1
            </span>
            <ChevronDown className="size-3.5 text-[var(--muted)]" />
          </div>
          <div className="space-y-1.5 px-2.5 pb-3">
            {fields.map((field) => (
              <motion.div
                key={field.id}
                layout
                draggable
                onDragStart={() => setDragId(field.id)}
                onDragEnd={() => setDragId(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (dragId) reorderFields(dragId, field.id);
                  setDragId(null);
                }}
                className={cn(dragId === field.id && "opacity-40")}
              >
                <motion.button
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => selectField(field)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg border bg-white px-2.5 py-2.5 text-left text-[12px] transition",
                    active?.id === field.id
                      ? "border-[var(--teal)] shadow-[0_4px_14px_-8px_rgba(35,35,42,.4)] ring-2 ring-[rgba(47,111,109,.08)]"
                      : "border-[var(--line-soft)] hover:border-[var(--line)]",
                  )}
                >
                  <span className="shrink-0 cursor-grab text-[var(--muted)]">
                    {icons[field.type]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-medium">{field.label}</b>
                    <span className="block font-mono text-[8.5px] uppercase tracking-[.1em] text-[var(--muted)]">
                      {typeLabel[field.type]}
                    </span>
                  </span>
                  {field.required && (
                    <Star className="size-3 shrink-0 fill-[#e2a83c] text-[#e2a83c]" />
                  )}
                </motion.button>
              </motion.div>
            ))}
            <button
              onClick={() => addField()}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--line-strong)] px-2 py-2 text-[11.5px] font-medium text-[var(--muted)] transition hover:border-[var(--teal)] hover:text-[var(--teal)]"
            >
              <Plus className="size-3.5" /> Add field
            </button>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--line-soft)] px-3.5 py-2.5">
            <span className="font-mono text-[9.5px] uppercase tracking-[.16em] text-[var(--muted)]">
              Page 2
            </span>
            <span className="font-mono text-[9px] text-[var(--muted)]">+</span>
          </div>
          <div className="px-2.5 pb-3">
            <div className="rounded-lg bg-[#f0eeea] px-3 py-2 text-center text-[11px] text-[var(--muted)]">
              Next page
            </div>
            <p className="mt-3 px-1 text-[9.5px] leading-relaxed text-[var(--muted)]">
              Drag fields to reorder. Changes save automatically.
            </p>
          </div>
        </aside>
        )}

        <section
          onDragOver={(e) => { e.preventDefault(); setDropActive(true); }}
          onDragLeave={() => setDropActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDropActive(false);
            const type = e.dataTransfer.getData("text/plain") as FieldType;
            if (type && types.includes(type)) addField(type);
          }}
          className={cn(
            "min-h-[720px] overflow-hidden rounded-2xl border bg-[#f9f9f7] transition",
            dropActive ? "border-[var(--teal)] ring-4 ring-[rgba(94,156,151,.18)]" : "border-[var(--line-soft)]",
          )}
        >
          {mode === "elements" ? (
            <div className="p-5">
              <div className="mb-4">
                <h2 className="text-[18px] font-bold tracking-[-.02em]">
                  Add something useful
                </h2>
                <p className="text-[11.5px] text-[var(--muted)]">
                  Every field type available on the public registration form.
                </p>
              </div>

              <p className="mb-2 mt-5 font-mono text-[9px] uppercase tracking-[.2em] text-[var(--muted)]">
                Suggested for events
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <motion.button
                    key={suggestion.label}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() =>
                      addField(suggestion.type, {
                        label: suggestion.label,
                        options: suggestion.options,
                      })
                    }
                    className="flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-[11px] font-medium transition hover:border-[var(--teal)] hover:text-[var(--teal)]"
                  >
                    <span className="text-[var(--teal)]">{suggestion.icon}</span>
                    {suggestion.label}
                    <Plus className="size-3 text-[var(--muted)]" />
                  </motion.button>
                ))}
              </div>

              <p className="mb-2 mt-6 font-mono text-[9px] uppercase tracking-[.2em] text-[var(--muted)]">
                Template packs — one click
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {TEMPLATE_PACKS.map((pack) => (
                  <motion.button
                    key={pack.id}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() =>
                      applyGenerated(
                        generateFieldsFromPrompt(pack.prompt, event).filter(
                          (g) => !fields.some((f) => f.label.toLowerCase() === g.label.toLowerCase()),
                        ),
                        "append",
                      )
                    }
                    className="rounded-xl border border-[var(--line-soft)] bg-white p-3 text-left transition hover:border-[var(--teal)] hover:shadow-[0_14px_30px_-20px_rgba(35,35,42,.4)]"
                  >
                    <b className="flex items-center gap-1.5 text-[12.5px]">
                      <Sparkles className="size-3.5 text-[var(--teal-dark)]" /> {pack.name}
                    </b>
                    <span className="mt-0.5 block text-[10.5px] text-[var(--muted)]">{pack.blurb}</span>
                  </motion.button>
                ))}
              </div>

              <p className="mb-2 mt-6 font-mono text-[9px] uppercase tracking-[.2em] text-[var(--muted)]">
                All field types
              </p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {types.map((type) => (
                  <button
                    key={type}
                    draggable
                    onDragStart={(e: React.DragEvent) => {
                      e.dataTransfer.setData("text/plain", type);
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => addField(type)}
                    className="group flex cursor-grab items-start gap-3 rounded-xl border border-[var(--line-soft)] bg-white p-3 text-left transition hover:-translate-y-0.5 hover:border-[var(--teal)] hover:shadow-[0_14px_30px_-20px_rgba(35,35,42,.4)] active:cursor-grabbing"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e8f1f0] text-[var(--teal)]">
                      {icons[type]}
                    </span>
                    <span>
                      <b className="block text-[12.5px]">{typeLabel[type]}</b>
                      <span className="text-[10.5px] text-[var(--muted)]">
                        {hasOptions(type) ? "With answer options" : "Free text answer"}
                      </span>
                    </span>
                    <Plus className="ml-auto size-3.5 text-[var(--muted)] opacity-0 transition group-hover:opacity-100" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-[760px] px-4 py-6 sm:px-6">
              <div className="rounded-2xl border border-[var(--line-soft)] bg-white p-5 shadow-[0_2px_4px_rgba(35,35,42,.03),0_30px_60px_-40px_rgba(35,35,42,.4)] sm:p-7">
                <div className="mb-6 border-b border-[var(--line-soft)] pb-5">
                  <p className="font-mono text-[9px] uppercase tracking-[.2em] text-[var(--muted)]">
                    {event.category} · Registration
                  </p>
                  <h2 className="mt-2 text-[24px] font-extrabold tracking-[-.025em]">
                    {event.name}
                  </h2>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--muted)]">
                    {event.description}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-[var(--muted)]">
                    <span className="rounded-full bg-[#f4f3f1] px-2.5 py-1">
                      {fields.length} fields
                    </span>
                    <span className="rounded-full bg-[#f4f3f1] px-2.5 py-1">
                      {requiredCount} required
                    </span>
                    <span className="rounded-full bg-[#dcf0ee] px-2.5 py-1 text-[#245957]">
                      Free entry
                    </span>
                  </div>
                </div>

                {active && (
                  <motion.div
                    key={active.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                  <div
                    className="rounded-xl border border-[var(--teal)] bg-white p-4 shadow-[0_2px_4px_rgba(35,35,42,.04),0_18px_40px_-30px_rgba(35,35,42,.5)] ring-2 ring-[rgba(47,111,109,.06)]"
                    style={{
                      maxWidth: `${style.width}%`,
                      borderRadius: style.radius + 4,
                    }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <GripVertical className="size-3.5 cursor-grab text-[var(--muted)]" />
                      <Star className="size-3.5 fill-[#e2a83c] text-[#e2a83c]" />
                      <b className="text-[13px]">{active.label || "Untitled field"}</b>
                      <span className="rounded-full bg-[#fff7ed] px-2 py-0.5 text-[9.5px] text-[#9a5a16]">
                        Custom field
                      </span>
                      <span className="rounded-full bg-[#f3e8ff] px-2 py-0.5 text-[9.5px] text-[#6b21a8]">
                        Internal
                      </span>
                      <div className="ml-auto flex items-center gap-2 text-[11px]">
                        <span className="text-[var(--muted)]">Required</span>
                        <Switch
                          checked={active.required}
                          onChange={(required) => updateActive({ required })}
                          label="Required field"
                        />
                        <button
                          aria-label="Duplicate field"
                          className="icon-btn grid size-7 place-items-center rounded-md text-[var(--muted)]"
                          onClick={() => duplicateField(active.id)}
                        >
                          <Copy className="size-3.5" />
                        </button>
                        <button
                          aria-label="Delete field"
                          className="icon-btn grid size-7 place-items-center rounded-md text-[var(--muted)] hover:text-[var(--danger)]"
                          onClick={() => removeField(active.id)}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      value={active.label}
                      onChange={(e) => updateActive({ label: e.target.value })}
                      placeholder="Field label"
                      className="mt-3 w-full border-0 border-b border-transparent bg-transparent px-0 py-1 text-[19px] font-semibold outline-none transition focus:border-[var(--line)]"
                      style={{ fontSize: Math.max(16, style.fontSize + 5) }}
                    />
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <select
                        value={active.type}
                        onChange={(e) => {
                          const nextType = e.target.value as FieldType;
                          const nextOptions = hasOptions(nextType)
                            ? active.options.length
                              ? active.options
                              : ["Option one", "Option two"]
                            : [];
                          updateActive({
                            type: nextType,
                            options: nextOptions,
                          });
                          setOptionsDraft(nextOptions.join("\n"));
                        }}
                        className="rounded-lg border border-[var(--line)] bg-white px-2.5 py-1.5 text-[11.5px] outline-none"
                      >
                        {types.map((type) => (
                          <option key={type} value={type}>
                            {typeLabel[type]}
                          </option>
                        ))}
                      </select>
                      <span className="font-mono text-[9px] uppercase tracking-[.1em] text-[var(--muted)]">
                        ID: {active.id}
                      </span>
                    </div>

                    {hasOptions(active.type) && (
                      <div className="mt-3">
                        <p className="mb-1 text-[10.5px] font-semibold text-[var(--muted)]">
                          Answer options · one per line
                        </p>
                        <textarea
                          value={optionsDraft}
                          onChange={(e) => {
                            setOptionsDraft(e.target.value);
                            updateActive({
                              options: e.target.value.split("\n"),
                            });
                          }}
                          rows={3}
                          className="w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-[12px] outline-none focus:border-[var(--teal)]"
                          placeholder={"Designer\nFounder\nStudent"}
                        />
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-1 rounded-lg border border-[var(--line)] p-1 text-[12px]">
                      {[
                        <Bold key="b" className="size-3.5" />,
                        <Italic key="i" className="size-3.5" />,
                        <Underline key="u" className="size-3.5" />,
                        <Strikethrough key="s" className="size-3.5" />,
                      ].map((icon, i) => (
                        <span
                          key={i}
                          className={cn(
                            "grid size-7 cursor-pointer place-items-center rounded",
                            i === 0 && "bg-[#f0eeea]",
                          )}
                        >
                          {icon}
                        </span>
                      ))}
                      <span className="px-1 text-[10px]">H1</span>
                      <span className="px-1 text-[10px]">H2</span>
                      <span className="grid size-7 place-items-center">
                        <List className="size-3.5" />
                      </span>
                      <span className="grid size-7 place-items-center">
                        <Link2 className="size-3.5" />
                      </span>
                    </div>

                    <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
                      Helpful copy is sent to participants when their answer{" "}
                      <b className="text-[var(--foreground)]">
                        does not match your own
                      </b>
                      .
                    </p>

                    <div className="mt-5 border-t border-[var(--line-soft)] pt-4">
                      <div className="flex items-center justify-between">
                        <b className="text-[12.5px]">Conditional logic</b>
                        <span className="font-mono text-[9px] uppercase tracking-[.12em] text-[var(--muted)]">
                          {conditions.length} rule{conditions.length > 1 ? "s" : ""}
                        </span>
                      </div>
                      <div className="mt-2.5 space-y-2">
                        {conditions.map((condition, index) => (
                          <div
                            key={index}
                            className="flex flex-wrap items-center gap-2 text-[11px]"
                          >
                            <span className="text-[var(--muted)]">↳ When</span>
                            <select
                              value={condition.field}
                              onChange={(e) =>
                                applyConditions(conditions.map((c, i) => i === index ? { ...c, field: e.target.value } : c))
                              }
                              className="min-w-[120px] flex-1 rounded-lg border border-[var(--line)] px-2.5 py-1.5 outline-none"
                            >
                              <option value="">Choose field</option>
                              {fields
                                .filter((f) => f.id !== active.id)
                                .map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.label}
                                  </option>
                                ))}
                            </select>
                            <select
                              value={condition.operator}
                              onChange={(e) =>
                                applyConditions(conditions.map((c, i) => i === index ? { ...c, operator: e.target.value as typeof c.operator } : c))
                              }
                              className="min-w-[100px] flex-1 rounded-lg border border-[var(--line)] px-2.5 py-1.5 outline-none"
                            >
                              <option>Equals</option>
                              <option>Does not equal</option>
                              <option>Is empty</option>
                            </select>
                            <input
                              value={condition.value}
                              onChange={(e) =>
                                applyConditions(conditions.map((c, i) => i === index ? { ...c, value: e.target.value } : c))
                              }
                              placeholder="Value"
                              className="min-w-[100px] flex-1 rounded-lg border border-[var(--line)] px-2.5 py-1.5 outline-none"
                            />
                            <button
                              aria-label="Remove condition"
                              onClick={() =>
                                applyConditions(conditions.filter((_, i) => i !== index))
                              }
                              className="text-[var(--muted)] hover:text-[var(--danger)]"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() =>
                          applyConditions([
                            ...conditions,
                            { field: "", operator: "Equals", value: "" },
                          ])
                        }
                        className="mt-2.5 text-[11.5px] font-semibold text-[#0e7490]"
                      >
                        + Add condition
                      </button>

                      <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
                        <Sparkles className="size-3.5 text-[#e2a83c]" />
                        <span className="w-[50px] text-[var(--muted)]">Action</span>
                        <span className="flex-1 rounded-lg border border-[var(--line)] px-2.5 py-1.5">
                          Reveal this field
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-[var(--line-soft)] pt-4">
                      <div className="flex items-center justify-between">
                        <b className="text-[12.5px]">Linking</b>
                        <Switch
                          checked={linking}
                          onChange={setLinking}
                          label="Link answer to a field"
                        />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                        <Link2 className="size-3.5 text-[var(--muted)]" />
                        <span className="w-[50px] text-[var(--muted)]">Connect</span>
                        <span className="flex flex-1 items-center justify-between gap-2 rounded-lg border border-[var(--line)] px-2.5 py-1.5">
                          {event.tickets[0]?.name || "Ticket category"}
                          <ChevronDown className="size-3" />
                        </span>
                        <span className="flex flex-1 items-center justify-between gap-2 rounded-lg border border-[var(--line)] px-2.5 py-1.5">
                          Save if filled
                          <ChevronDown className="size-3" />
                        </span>
                      </div>
                    </div>
                  </div>
                  </motion.div>
                )}

                <div
                  className="mt-4 space-y-4 rounded-xl border border-[var(--line-soft)] bg-white p-4"
                  style={{ borderRadius: style.radius, gap: style.gap }}
                >
                  {fields
                    .filter((f) => f.id !== active?.id)
                    .map((field) => (
                      <button
                        key={field.id}
                        onClick={() => selectField(field)}
                        className={cn("block text-left", field.width === "half" ? "w-[calc(50%-8px)]" : "w-full")}
                      >
                        <span className="mb-1 flex items-center gap-1.5 text-[12px] font-semibold">
                          {field.label}
                          {field.required && (
                            <span className="text-[var(--danger)]">*</span>
                          )}
                        </span>
                        {field.type === "CHECKBOX" || field.type === "RADIO" ? (
                          <span className="flex flex-wrap gap-1.5">
                            {field.options.slice(0, 4).map((option) => (
                              <span
                                key={option}
                                className="flex items-center gap-1.5 rounded-md border border-[var(--line-soft)] bg-[#fcfcfb] px-2 py-1 text-[10.5px] text-[var(--muted)]"
                              >
                                <span className="grid size-3 place-items-center rounded-[3px] border border-[var(--line-strong)] text-[7px]">
                                  {field.type === "RADIO" ? "" : "✓"}
                                </span>
                                {option}
                              </span>
                            ))}
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "flex items-center rounded-lg border border-[var(--line)] bg-[#fcfcfb] px-3 text-[11.5px] text-[var(--muted)]",
                              field.type === "LONG" ? "min-h-16 items-start py-2" : "min-h-10",
                            )}
                            style={{ fontSize: style.fontSize }}
                          >
                            {field.type === "LONG"
                              ? "Long answer text…"
                              : field.type === "DROPDOWN"
                                ? "Select an option ▾"
                                : field.type === "DATE"
                                  ? "DD / MM / YYYY"
                                  : field.type === "FILE"
                                    ? "Choose a file…"
                                    : field.placeholder || `Enter ${field.label.toLowerCase()}`}
                          </span>
                        )}
                      </button>
                    ))}
                </div>

                <button
                  onClick={() => addField()}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--line-strong)] py-2.5 text-[12px] font-medium text-[var(--muted)] transition hover:border-[var(--teal)] hover:text-[var(--teal)]"
                >
                  <Plus className="size-3.5" /> Add another field
                </button>

                <button className="mt-4 w-full rounded-lg bg-[var(--teal)] py-2.5 text-[12.5px] font-semibold text-white">
                  Complete registration
                </button>
              </div>
            </div>
          )}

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
            <button
              onClick={() => {
                setSaved(true);
                toast("Registration form saved");
              }}
              className="rounded-lg bg-[var(--teal)] px-4 py-2 text-[12px] font-semibold text-white"
            >
              Save changes
            </button>
          </div>
        </section>

        {!focus && (
        <aside className="inspector space-y-3 rounded-2xl border border-[var(--line-soft)] p-3">
          <InspectorSection title="Form" defaultOpen>
            <div className="space-y-3">
              <InspectorField label="Form title">
                <input
                  value={event.formSettings?.title || ""}
                  onChange={(e) => updateEvent(event.id, { formSettings: { ...event.formSettings, title: e.target.value } })}
                  placeholder={`Register for ${event.name}`}
                  className="h-9 w-full rounded-lg border border-[var(--line)] bg-white px-2.5 text-[12px] outline-none"
                />
              </InspectorField>
              <InspectorField label="Intro text">
                <textarea
                  rows={2}
                  value={event.formSettings?.intro || ""}
                  onChange={(e) => updateEvent(event.id, { formSettings: { ...event.formSettings, intro: e.target.value } })}
                  placeholder="A few details, then your seat is saved."
                  className="w-full rounded-lg border border-[var(--line)] bg-white px-2.5 py-2 text-[12px] outline-none"
                />
              </InspectorField>
              <InspectorField label="Submit button label">
                <input
                  value={event.formSettings?.submitLabel || ""}
                  onChange={(e) => updateEvent(event.id, { formSettings: { ...event.formSettings, submitLabel: e.target.value } })}
                  placeholder="Complete registration"
                  className="h-9 w-full rounded-lg border border-[var(--line)] bg-white px-2.5 text-[12px] outline-none"
                />
              </InspectorField>
            </div>
          </InspectorSection>
          <InspectorSection title="Field" defaultOpen>
            <Segmented
              options={["CONTENT", "STYLE"]}
              value={inspectorTab}
              onChange={setInspectorTab}
            />
            {inspectorTab === "CONTENT" ? (
              <div className="mt-4 space-y-3">
                <InspectorField label="Label">
                  <input
                    value={active?.label || ""}
                    onChange={(e) => updateActive({ label: e.target.value })}
                    className="h-9 w-full rounded-lg border border-[var(--line)] bg-white px-2.5 text-[12px] outline-none"
                  />
                </InspectorField>
                <InspectorField label="Helper text">
                  <textarea
                    rows={2}
                    value={active?.helpText || ""}
                    onChange={(e) => updateActive({ helpText: e.target.value })}
                    placeholder="Shown beneath the field"
                    className="w-full rounded-lg border border-[var(--line)] bg-white px-2.5 py-2 text-[12px] outline-none"
                  />
                </InspectorField>
                <button
                  onClick={() => active && updateActive({ helpText: helpTextFor(active) })}
                  className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--teal-dark)] transition hover:brightness-125"
                >
                  <Sparkles className="size-3.5" /> Write helper text for me
                </button>
                <InspectorField label="Placeholder">
                  <input
                    value={active?.placeholder || ""}
                    onChange={(e) => updateActive({ placeholder: e.target.value })}
                    placeholder={`Enter ${active?.label.toLowerCase() || "answer"}`}
                    className="h-9 w-full rounded-lg border border-[var(--line)] bg-white px-2.5 text-[12px] outline-none"
                  />
                </InspectorField>
                <div>
                  <span className="mb-1.5 block font-mono text-[9.5px] uppercase tracking-[.18em] text-[var(--muted)]">
                    Field width
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["half", "full"] as const).map((w) => (
                      <button
                        key={w}
                        onClick={() => updateActive({ width: w })}
                        className={cn(
                          "rounded-lg border py-2 text-[11px] font-medium capitalize transition",
                          (active?.width || "full") === w
                            ? "border-[#111111] bg-[#111111] text-white"
                            : "border-[var(--line)] bg-white hover:border-[var(--line-strong)]",
                        )}
                      >
                        {w === "half" ? "Half row" : "Full row"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
            <>
            <div className="mt-4 space-y-2">
              <SliderRow
                label="WIDTH"
                min={40}
                max={100}
                value={style.width}
                unit="%"
                onChange={(width) => {
                  setStyle((s) => ({ ...s, width }));
                  setSaved(false);
                }}
              />
              <SliderRow
                label="RADIUS"
                min={0}
                max={24}
                value={style.radius}
                onChange={(radius) => setStyle((s) => ({ ...s, radius }))}
              />
              <SliderRow
                label="GAP"
                min={0}
                max={32}
                value={style.gap}
                onChange={(gap) => setStyle((s) => ({ ...s, gap }))}
              />
              <SliderRow
                label="FONT"
                min={10}
                max={20}
                value={style.fontSize}
                onChange={(fontSize) => setStyle((s) => ({ ...s, fontSize }))}
              />
            </div>
            <div className="mt-3 rounded-xl bg-[rgba(47,111,109,.06)] p-3 text-[10.5px] leading-relaxed text-[var(--muted)]">
              <b className="text-[var(--teal)]">Design note.</b> Keep field labels
              short. Participants scan labels, not sentences.
            </div>
            </>
            )}
          </InspectorSection>

          <InspectorSection title="Validation" defaultOpen>
            <div className="space-y-2">
              <ToggleRow
                label="Required field"
                description="Must be completed to register"
                checked={active?.required || false}
                onChange={(required) => updateActive({ required })}
              />
              <p className="rounded-lg bg-[#f4f3f1] px-3 py-2 text-[11px] leading-relaxed text-[var(--muted)]">
                One registration per email address is enforced by the server for every event.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <InspectorField label="Min length">
                  <input
                    type="number"
                    value={active?.minLength || ""}
                    onChange={(e) =>
                      updateActive({
                        minLength: Number(e.target.value) || undefined,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-[var(--line)] bg-white px-2.5 text-[12px] outline-none"
                  />
                </InspectorField>
                <InspectorField label="Max length">
                  <input
                    type="number"
                    value={active?.maxLength || ""}
                    onChange={(e) =>
                      updateActive({
                        maxLength: Number(e.target.value) || undefined,
                      })
                    }
                    className="h-9 w-full rounded-lg border border-[var(--line)] bg-white px-2.5 text-[12px] outline-none"
                  />
                </InspectorField>
              </div>
            </div>
          </InspectorSection>

          <InspectorSection title="Logic">
            <div className="space-y-2 text-[11.5px] text-[var(--muted)]">
              <p>
                {conditions.length} condition
                {conditions.length > 1 ? "s" : ""} decide whether this field is
                revealed.
              </p>
              {conditions.slice(0, 2).map((condition, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-lg border border-[var(--line-soft)] bg-white px-2.5 py-2"
                >
                  <span className="font-mono text-[9px] text-[#0e7490]">IF</span>
                  <span className="flex-1 truncate">
                    {condition.field
                      ? fields.find((f) => f.id === condition.field)?.label
                      : "No field selected"}
                  </span>
                  <span className="text-[10px]">{condition.operator}</span>
                </div>
              ))}
              <button
                onClick={() => setMode("form")}
                className="w-full rounded-lg border border-dashed border-[var(--line-strong)] py-2 text-[11px] font-medium"
              >
                Edit conditions
              </button>
            </div>
          </InspectorSection>

          <InspectorSection title="Advanced">
            <div className="space-y-2.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Field ID</span>
                <span className="font-mono text-[10px]">{active?.id}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Type</span>
                <span>{active ? typeLabel[active.type] : "—"}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Position</span>
                <span>{fields.findIndex((f) => f.id === active?.id) + 1}</span>
              </div>
            </div>
          </InspectorSection>
        </aside>
        )}
      </div>

      <TemplateLibrarySheet
        kind="form"
        open={tplOpen}
        onClose={() => setTplOpen(false)}
        getPayload={() => fields}
        onApply={(payload, mode) => {
          const incoming = payload as FormField[];
          const mapped = incoming.map((f, i) => ({
            ...f,
            id: `fld_${Date.now()}_${i}`,
            position: mode === "append" ? fields.length + i : i,
          }));
          commit(mode === "replace" ? mapped : [...fields, ...mapped]);
          if (mapped[0]) selectField(mapped[0]);
          toast(`Form template applied (${mapped.length} fields)`);
        }}
      />
      <AutoFormSheet
        event={event}
        open={autoOpen}
        onClose={() => setAutoOpen(false)}
        onApply={applyGenerated}
      />
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Preview · ${event.name}`}
        description="This is exactly what participants see. Test a submission below."
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPreviewOpen(false)}>
              Close preview
            </Button>
            <Button
              icon={<Check className="size-4" />}
              onClick={() => {
                const errors = validateAnswers(fields, previewValues);
                setPreviewErrors(errors);
                if (!Object.keys(errors).length) {
                  toast("Preview looks good — no registration was created");
                }
              }}
            >
              Test registration
            </Button>
          </>
        }
      >
        <div className="dotbg rounded-xl border border-[var(--line-soft)] p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-[520px] rounded-xl bg-white p-5 shadow-[0_18px_50px_-26px_rgba(35,35,42,.45)]"
          >
            <p className="font-mono text-[9px] uppercase tracking-[.2em] text-[var(--muted)]">
              {event.category} · Registration
            </p>
            <h3 className="mt-2 text-[22px] font-extrabold tracking-[-.025em]">
              {event.name}
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)]">
              {event.description}
            </p>
            <div className="mt-4">
              <FormRenderer
                fields={fields}
                values={previewValues}
                errors={previewErrors}
                onChange={(id, value) => {
                  setPreviewValues((v) => ({ ...v, [id]: value }));
                  setPreviewErrors((e) => ({ ...e, [id]: "" }));
                }}
              />
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-[#f4f3f1] px-3 py-2 text-[10.5px] text-[var(--muted)]">
              <Check className="size-3.5 text-[var(--teal)]" />
              Your details stay private to the organizer.
            </div>
          </motion.div>
        </div>
      </Modal>
    </div>
  );
}
