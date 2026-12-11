"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  LayoutTemplate,
  Sparkles,
} from "lucide-react";
import { usePlatform } from "@/lib/store";
import type { EventItem, FormField } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/navigation";
import { TemplateSection } from "@/components/features/template-sections";
import { buildTemplateSections } from "@/lib/landing-ai";
import { generateFieldsFromPrompt } from "@/lib/form-ai";
import { listTemplates, type SavedTemplate } from "@/lib/templates";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

const steps = [
  "The essentials",
  "Media & capacity",
  "Landing page + form",
  "Review & publish",
];

const blank: Omit<EventItem, "id" | "organizationId" | "createdAt"> = {
  name: "",
  slug: "",
  category: "Technology",
  description: "",
  date: "",
  startTime: "09:00",
  endTime: "17:00",
  venue: "",
  mode: "OFFLINE",
  status: "DRAFT",
  registrationOpen: false,
  registrationStart: "",
  registrationEnd: "",
  capacity: 200,
  banner: 0,
  logo: "",
  contactEmail: "hello@luminacollective.com",
  organizerName: "Lumina Collective",
  theme: { color: "#3f7d78", font: "editorial", template: "editorial" },
  sections: [],
  fields: [],
  tickets: [],
};

type LandingChoice = "cosmic" | "classic" | "minimal";
type EventWizardForm = typeof blank;
type FormPreset = "auto" | "quick" | "detailed" | "workshop" | "social";

const FORM_PRESETS: { id: FormPreset; title: string; blurb: string; prompt: string }[] = [
  {
    id: "auto",
    title: "Auto from my description",
    blurb: "We read your event text and draft the right questions",
    prompt: "",
  },
  {
    id: "quick",
    title: "Quick signup",
    blurb: "Name, email and phone — 30 seconds",
    prompt: "Quick signup phone",
  },
  {
    id: "detailed",
    title: "Detailed conference",
    blurb: "Company, sessions, dietary, accessibility, goals",
    prompt: "Detailed registration: company or job title, sessions you are excited for, workshops, what do you hope to learn, dietary requirements, accessibility needs, how did you hear about us",
  },
  {
    id: "workshop",
    title: "Workshop",
    blurb: "Level, goals, accessibility, laptop-ready",
    prompt: "Hands-on workshop: experience level, what do you hope to learn, accessibility needs, dietary requirements, phone number",
  },
  {
    id: "social",
    title: "Social / celebration",
    blurb: "Guests, food notes, phone",
    prompt: "Celebration with food and drinks: dietary requirements, allergies, bringing guests, phone number, how did you hear about us",
  },
];

export function EventWizard() {
  const { createEvent } = usePlatform();
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<EventWizardForm>(() => {
    try {
      const raw = localStorage.getItem("gatherly_wizard_draft");
      if (raw) {
        const saved = JSON.parse(raw) as { form?: EventWizardForm };
        if (saved?.form) return { ...blank, ...saved.form };
      }
    } catch { /* ignore */ }
    return blank;
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [landing, setLanding] = useState<LandingChoice>(() => {
    try { const raw = localStorage.getItem("gatherly_wizard_draft"); const saved = raw ? JSON.parse(raw) : null; if (saved?.landing === "classic" || saved?.landing === "minimal" || saved?.landing === "cosmic") return saved.landing; } catch { /* ignore */ }
    return "cosmic";
  });
  const [formPreset, setFormPreset] = useState<FormPreset>(() => {
    try { const raw = localStorage.getItem("gatherly_wizard_draft"); const saved = raw ? JSON.parse(raw) : null; if (saved?.formPreset) return saved.formPreset; } catch { /* ignore */ }
    return "auto";
  });
  const [publishing, setPublishing] = useState(false);
  const [savedLanding, setSavedLanding] = useState<SavedTemplate[]>([]);
  const [savedForms, setSavedForms] = useState<SavedTemplate[]>([]);
  const [savedLandingId, setSavedLandingId] = useState("");
  const [savedFormId, setSavedFormId] = useState("");
  useEffect(() => {
    void listTemplates("landing").then(setSavedLanding);
    void listTemplates("form").then(setSavedForms);
  }, []);

  const set = (key: keyof typeof blank, value: unknown) =>
    setForm((f) => ({ ...f, [key]: value }));

  const eventLike = {
    id: "new",
    name: form.name || "Your event",
    category: form.category,
    description: form.description,
    date: form.date || "2027-01-01",
    venue: form.venue || "Venue to be announced",
    organizerName: form.organizerName,
    tickets: [{ id: "t1", name: "General admission", description: "", capacity: form.capacity, position: 0 }],
  };

  const previewFields = useMemo(() => {
    const preset = FORM_PRESETS.find((p) => p.id === formPreset)!;
    const prompt =
      formPreset === "auto"
        ? `${form.name} ${form.category} ${form.description} ${form.venue}`
        : preset.prompt;
    return generateFieldsFromPrompt(prompt, eventLike);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formPreset, form.name, form.category, form.description, form.venue]);

  const previewSections = useMemo(
    () =>
      landing === "cosmic"
        ? buildTemplateSections(eventLike, "", "cosmic")
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [landing, form.name, form.category, form.description, form.venue, form.date],
  );

  function next() {
    const nextErrors: Record<string, string> = {};
    if (step === 1) {
      if (form.name.trim().length < 3)
        nextErrors.name = "Give your event a name with at least 3 characters.";
      if (!form.date) nextErrors.date = "Choose an event date.";
      if (!form.venue.trim()) nextErrors.venue = "Add a venue or meeting link.";
      if (form.description.trim().length < 10)
        nextErrors.description = "Add a description of at least 10 characters.";
    }
    if (step === 2 && form.capacity < 1)
      nextErrors.capacity = "Capacity must be at least 1.";
    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) setStep((s) => Math.min(4, s + 1));
  }

  async function finish(publish: boolean) {
    setPublishing(true);
    const savedFormTpl = savedForms.find((t) => t.id === savedFormId);
    const generatedFields = savedFormTpl
      ? (savedFormTpl.payload as { label: string; type: FormField["type"]; required?: boolean; options?: string[]; placeholder?: string; helpText?: string; width?: "half" | "full" }[]).map((f) => ({
          key: f.label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          label: f.label,
          type: f.type,
          required: !!f.required,
          options: f.options || [],
          placeholder: f.placeholder,
          helpText: f.helpText,
          width: f.width || ("half" as const),
          reason: "Saved form template",
        }))
      : previewFields;
    const fields: FormField[] = generatedFields.map((g, i) => ({
      id:
        g.key === "full-name"
          ? "fld_name"
          : g.key === "email-address"
            ? "fld_email"
            : `fld_${g.key}`,
      label: g.label,
      type: g.type,
      required: g.required,
      options: g.options,
      placeholder: g.placeholder,
      helpText: g.helpText,
      width: g.width,
      position: i,
    }));

    const classicSections: EventItem["sections"] = [
      {
        id: "sec_about",
        type: "about",
        title: "About the event",
        content: form.description,
        visible: true,
        position: 0,
      },
      {
        id: "sec_schedule",
        type: "schedule",
        title: "Event schedule",
        content: "Your detailed schedule will appear here.",
        visible: true,
        position: 1,
      },
      {
        id: "sec_venue",
        type: "venue",
        title: "Venue details",
        content: form.venue,
        visible: true,
        position: 2,
      },
      {
        id: "sec_faq",
        type: "faq",
        title: "Frequently asked questions",
        content: "Answers to common questions will appear here.",
        visible: true,
        position: 3,
      },
    ];

    const savedLandingTpl = savedLanding.find((t) => t.id === savedLandingId);
    const templateSections = savedLandingTpl
      ? (savedLandingTpl.payload as EventItem["sections"]).map((sec, i) => ({
          ...sec,
          id: `sec_${Date.now()}_${i}`,
          position: i,
        }))
      : landing === "cosmic"
        ? buildTemplateSections(eventLike, "", "cosmic")
        : landing === "minimal"
          ? buildTemplateSections(eventLike, "", "minimal")
          : [];

    const sections = savedLandingTpl
      ? templateSections
      : landing === "classic"
        ? classicSections
        : [
            ...templateSections,
            ...classicSections.map((s, i) => ({
              ...s,
              position: templateSections.length + i,
            })),
          ];

    let event;
    try {
      event = await createEvent({
      ...form,
      status: publish ? "PUBLISHED" : "DRAFT",
      registrationOpen: publish,
      sections,
      fields,
      tickets: [
        {
          id: "tkt_general",
          name: "General admission",
          description: "Full access to the event.",
          capacity: form.capacity,
          position: 0,
        },
      ],
    });
    } catch {
      setPublishing(false);
      toast("Could not create the event on the server. Please sign in and try again.", "error");
      return;
    }
    setPublishing(false);
    if (publish && event.id.startsWith("evt_")) {
      try { localStorage.setItem("gatherly_wizard_draft", JSON.stringify({ form, landing, formPreset })); } catch { /* ignore */ }
      toast("Saved as a local demo draft only. Sign in with the API connected to publish for real.", "error");
      router.push("/login?next=/events/new");
      return;
    }
    try { localStorage.removeItem("gatherly_wizard_draft"); } catch { /* ignore */ }
    if (publish) {
      toast("Your event is live");
      router.push(`/e/${event.slug}`);
    } else {
      toast("Draft saved");
      router.push(`/events/${event.id}`);
    }
  }

  const landingOptions: {
    id: LandingChoice;
    title: string;
    blurb: string;
    thumb: React.ReactNode;
  }[] = [
    {
      id: "cosmic",
      title: "Cosmic sky template",
      blurb: "Sunrise hero, floating clouds, bento cards, giant closer — your landpage.zip design, fully editable.",
      thumb: (
        <span className="relative block h-28 overflow-hidden rounded-xl" style={{ background: "linear-gradient(180deg,#eef3ec,#fbf3f2)" }}>
          <img src="/landing-template/assets/cloud-9.webp" alt="" className="absolute -left-4 bottom-0 w-3/4 opacity-90" />
          <span className="absolute bottom-[-38px] left-1/2 size-24 -translate-x-1/2 rounded-full" style={{ background: "radial-gradient(circle at 50% 30%,#fde3df,#f19aa0)" }} />
          <span className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap text-[13px] font-light tracking-tight text-[#121212]">
            {form.name || "Your event"}
          </span>
        </span>
      ),
    },
    {
      id: "classic",
      title: "Classic Gatherly",
      blurb: "Dark editorial hero with story sections — the original workspace look.",
      thumb: (
        <span className="block h-28 rounded-xl bg-[#23232a] p-4">
          <span className="block text-[15px] font-light text-white">{form.name || "Your event"}</span>
          <span className="mt-2 block h-1.5 w-16 rounded-full bg-[#e3f58a]" />
          <span className="mt-3 block h-2 w-3/4 rounded bg-white/25" />
          <span className="mt-1 block h-2 w-1/2 rounded bg-white/15" />
        </span>
      ),
    },
    {
      id: "minimal",
      title: "Cosmic, minimal",
      blurb: "Same template sections with a calmer hero — no cloud artwork.",
      thumb: (
        <span className="block h-28 rounded-xl bg-[#f8f7f3] p-4">
          <span className="block text-[15px] font-light text-[#121212]">{form.name || "Your event"}</span>
          <span className="mt-2 block h-1.5 w-10 rounded-full bg-[#5e9c97]" />
          <span className="mt-3 block h-2 w-3/4 rounded bg-black/10" />
          <span className="mt-1 block h-2 w-1/2 rounded bg-black/5" />
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Create event"
        title="Bring your next gathering to life"
        description="Pick a landing template and a form — every word stays editable, then publish and watch it go live."
        actions={
          <span className="text-[11px] text-[var(--muted)]">
            Draft saved locally
          </span>
        }
      />

      <div className="mx-auto mb-7 flex max-w-4xl items-center">
        {steps.map((label, i) => (
          <div key={label} className="flex flex-1 items-center last:flex-none">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "grid size-7 place-items-center rounded-full border text-[11px] font-bold",
                  step > i + 1
                    ? "border-[var(--teal)] bg-[var(--lime-soft)] text-[var(--teal-dark)]"
                    : step === i + 1
                      ? "border-[#111111] bg-[#111111] text-white"
                      : "border-[#cfcfca] text-[var(--muted)]",
                )}
              >
                {step > i + 1 ? <Check className="size-3" /> : i + 1}
              </span>
              <span
                className={cn(
                  "hidden text-[11px] font-medium sm:block",
                  step === i + 1 ? "text-[#1b1b1b]" : "text-[var(--muted)]",
                )}
              >
                {label}
              </span>
            </div>
            {i < 3 && <div className="mx-3 h-px flex-1 bg-[#e2e2de]" />}
          </div>
        ))}
      </div>

      <Card className="mx-auto max-w-4xl p-6 sm:p-8">
        <div className="mb-6">
          <h2 className="text-[22px] font-normal tracking-[-.02em]">
            {
              [
                "Tell us about your event",
                "Give it a face",
                "Landing page + registration form",
                "One last look — then go live",
              ][step - 1]
            }
          </h2>
          <p className="mt-1 text-[12px] text-[var(--muted)]">
            {
              [
                "Start with the details participants need most.",
                "Add imagery that captures the feeling of your event.",
                "Choose the template and the questions — both fully editable later.",
                "Preview exactly what will be live, then publish.",
              ][step - 1]
            }
          </p>
        </div>

        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Event name" required error={errors.name} className="sm:col-span-2">
              <Input
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. FutureForward 2027"
                invalid={!!errors.name}
              />
            </Field>
            <Field label="Description" required error={errors.description} className="sm:col-span-2">
              <Textarea
                rows={4}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="What makes this gathering special? Mention food, sessions or accessibility and the auto-form will pick them up."
                invalid={!!errors.description}
              />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={(e) => set("category", e.target.value)}>
                {["Technology", "Design", "Business", "Arts", "Education", "Community"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Event type">
              <Select value={form.mode} onChange={(e) => set("mode", e.target.value)}>
                <option value="OFFLINE">Offline</option>
                <option value="ONLINE">Online</option>
              </Select>
            </Field>
            <Field label="Date" required error={errors.date}>
              <Input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} invalid={!!errors.date} />
            </Field>
            <Field label="Start & end time">
              <div className="flex gap-2">
                <Input type="time" value={form.startTime} onChange={(e) => set("startTime", e.target.value)} />
                <Input type="time" value={form.endTime} onChange={(e) => set("endTime", e.target.value)} />
              </div>
            </Field>
            <Field label="Venue / location" required error={errors.venue} className="sm:col-span-2">
              <Input
                value={form.venue}
                onChange={(e) => set("venue", e.target.value)}
                placeholder="Venue name, city, or meeting link"
                invalid={!!errors.venue}
              />
            </Field>
            <Field label="Organizer">
              <Input value={form.organizerName} onChange={(e) => set("organizerName", e.target.value)} />
            </Field>
            <Field label="Contact email">
              <Input type="email" value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Maximum capacity" error={errors.capacity}>
              <Input type="number" min={1} value={form.capacity} onChange={(e) => set("capacity", Number(e.target.value))} />
            </Field>
            <Field label="Promotional video URL">
              <Input type="url" value={form.videoUrl || ""} onChange={(e) => set("videoUrl", e.target.value)} placeholder="https://youtube.com/watch?v=…" />
            </Field>
            <Field label="Registration opens">
              <Input type="date" value={form.registrationStart} onChange={(e) => set("registrationStart", e.target.value)} />
            </Field>
            <Field label="Registration closes">
              <Input type="date" value={form.registrationEnd} onChange={(e) => set("registrationEnd", e.target.value)} />
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-7">
            <div>
              <p className="mb-2 flex items-center gap-2 text-[12px] font-medium">
                <LayoutTemplate className="size-4 text-[var(--teal-dark)]" />
                1 · Landing page template
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {landingOptions.map((option) => (
                  <button
                    key={option.id}
                    onClick={() => setLanding(option.id)}
                    className={cn(
                      "rounded-2xl border bg-white p-3 text-left transition",
                      landing === option.id
                        ? "border-[#111111] ring-2 ring-[rgba(227,245,138,.7)]"
                        : "border-[var(--line)] hover:border-[#cfcfca]",
                    )}
                  >
                    {option.thumb}
                    <span className="mt-3 flex items-center justify-between">
                      <b className="text-[13px] font-medium">{option.title}</b>
                      {landing === option.id && <Badge tone="green">Selected</Badge>}
                    </span>
                    <span className="mt-1 block text-[11px] leading-relaxed text-[var(--muted)]">
                      {option.blurb}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 flex items-center gap-2 text-[12px] font-medium">
                <Sparkles className="size-4 text-[#c98f26]" />
                2 · Registration form template
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {FORM_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => setFormPreset(preset.id)}
                    className={cn(
                      "rounded-2xl border bg-white p-3.5 text-left transition",
                      formPreset === preset.id
                        ? "border-[#111111] ring-2 ring-[rgba(227,245,138,.7)]"
                        : "border-[var(--line)] hover:border-[#cfcfca]",
                    )}
                  >
                    <span className="flex items-center justify-between">
                      <b className="text-[12.5px] font-medium">{preset.title}</b>
                      {formPreset === preset.id && <Badge tone="green">Selected</Badge>}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-[var(--muted)]">{preset.blurb}</span>
                  </button>
                ))}
              </div>
              {(savedLanding.length > 0 || savedForms.length > 0) && (
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {savedLanding.length > 0 && (
                    <Field label="My saved landing template">
                      <Select value={savedLandingId} onChange={(e) => setSavedLandingId(e.target.value)}>
                        <option value="">None — use the template above</option>
                        {savedLanding.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </Select>
                    </Field>
                  )}
                  {savedForms.length > 0 && (
                    <Field label="My saved form template">
                      <Select value={savedFormId} onChange={(e) => setSavedFormId(e.target.value)}>
                        <option value="">None — use the form template above</option>
                        {savedForms.map((t) => (
                          <option key={t.id} value={t.id}>{t.name}</option>
                        ))}
                      </Select>
                    </Field>
                  )}
                </div>
              )}
              <div className="mt-3 rounded-2xl bg-[#f6f6f4] p-4">
                <p className="mb-2 font-mono text-[9px] uppercase tracking-[.18em] text-[var(--muted)]">
                  Your form will ask ({previewFields.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {previewFields.map((f) => (
                    <span key={f.key} className="rounded-full bg-white px-2.5 py-1 text-[11px] shadow-sm">
                      {f.label}
                      {f.required ? " *" : ""}
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[10.5px] text-[var(--muted)]">
                  Every question stays editable in the form builder afterwards.
                </p>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-[var(--line)]">
              {landing !== "classic" && previewSections[0] ? (
                <div className="tpl-root pointer-events-none max-h-[380px] overflow-hidden">
                  <TemplateSection section={previewSections[0]} interactive={false} />
                </div>
              ) : (
                <div className="grain bg-[var(--ink-900)] p-8 text-white">
                  <Badge tone="dark">{form.category}</Badge>
                  <h2 className="display-title mt-4 text-4xl" style={{ fontFamily: "Geist, Inter, sans-serif", fontWeight: 300 }}>
                    {form.name || "Your event name"}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm text-white/55">
                    {form.description || "Your event description will appear here."}
                  </p>
                  <p className="mt-5 text-xs text-white/60">
                    {form.date} · {form.startTime}–{form.endTime} · {form.venue}
                  </p>
                </div>
              )}
              <div className="bg-white p-5">
                <p className="mb-2 font-mono text-[9px] uppercase tracking-[.18em] text-[var(--muted)]">
                  Registration form · {previewFields.length} fields ·{" "}
                  {landing === "cosmic" ? "Cosmic template page" : landing === "minimal" ? "Cosmic minimal page" : "Classic page"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {previewFields.map((f) => (
                    <span key={f.key} className="rounded-full bg-[#f6f6f4] px-2.5 py-1 text-[11px]">
                      {f.label}
                      {f.required ? " *" : ""}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <p className="flex items-center gap-2 text-[11.5px] text-[var(--muted)]">
              <Sparkles className="size-3.5 text-[var(--teal-dark)]" />
              Publishing opens registration instantly — you’ll land on the live public page to see it.
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e2de] pt-5">
          <Button
            variant="ghost"
            onClick={() => (step === 1 ? router.back() : setStep((s) => s - 1))}
            icon={<ArrowLeft className="size-4" />}
          >
            {step === 1 ? "Cancel" : "Back"}
          </Button>
          <div className="flex gap-2">
            {step === 4 && (
              <Button variant="secondary" onClick={() => void finish(false)} loading={publishing}>
                Save as draft
              </Button>
            )}
            <Button
              variant={step === 4 ? "lime" : "dark"}
              loading={publishing}
              onClick={() => (step === 4 ? void finish(true) : next())}
            >
              {step === 4 ? "Publish & view live" : "Continue"}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
