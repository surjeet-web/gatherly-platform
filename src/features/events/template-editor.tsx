"use client";
import { Eraser, Plus, Trash2 } from "lucide-react";
import type { PageSection, TemplateContent } from "@/lib/types";
import { parseTemplateContent, stringifyTemplateContent } from "@/lib/types";
import { TEMPLATE_IMAGES } from "@/lib/landing-ai";
import { InspectorField } from "@/components/ui/inspector";
import { Input, Textarea } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const inputCls =
  "h-9 w-full rounded-lg border border-[var(--line)] bg-white px-2.5 text-[12px] outline-none focus:border-[var(--teal)]";

export function TemplateEditor({
  section,
  onChange,
}: {
  section: PageSection;
  onChange: (content: string, title?: string) => void;
}) {
  const c = parseTemplateContent(section.content);
  const set = (patch: Partial<TemplateContent>, title?: string) =>
    onChange(stringifyTemplateContent({ ...c, ...patch }), title);

  const showItems = [
    "bento", "features", "showcase", "stack", "steps", "sky", "main",
    "schedule", "speakers", "sponsors", "faq",
  ].includes(section.type);
  const showStats = section.type === "engine";
  const showImage = ["hero", "engine"].includes(section.type);

  return (
    <div className="space-y-3">
      <InspectorField label="Heading">
        <Input
          value={c.heading}
          onChange={(e) =>
            set({ heading: e.target.value }, e.target.value || section.title)
          }
          className="bg-white"
        />
      </InspectorField>

      {(section.type === "hero" || section.type === "cta" || section.type === "engine" || section.type === "features" || section.type === "stack") && (
        <InspectorField label="Accent line (gradient)">
          <Input
            value={c.accent || ""}
            onChange={(e) => set({ accent: e.target.value })}
            className="bg-white"
            placeholder="The highlighted part of the heading"
          />
        </InspectorField>
      )}

      {(section.type === "hero" || section.type === "sky" || section.type === "steps" || section.type === "rituals") && (
        <InspectorField label="Kicker">
          <Input
            value={c.kicker || ""}
            onChange={(e) => set({ kicker: e.target.value })}
            className="bg-white"
          />
        </InspectorField>
      )}

      <InspectorField label={section.type === "steps" ? "Intro line" : "Body copy"}>
        <Textarea
          rows={3}
          value={c.sub || c.body || ""}
          onChange={(e) => set({ sub: e.target.value, body: e.target.value })}
          className="bg-white"
        />
      </InspectorField>

      {section.type === "rituals" && (
        <InspectorField label="Note">
          <Input
            value={c.note || ""}
            onChange={(e) => set({ note: e.target.value })}
            className="bg-white"
          />
        </InspectorField>
      )}

      <div className="grid grid-cols-2 gap-2">
        <InspectorField label="Primary button">
          <Input
            value={c.ctaPrimary || ""}
            onChange={(e) => set({ ctaPrimary: e.target.value })}
            className="bg-white"
            placeholder="Save your seat"
          />
        </InspectorField>
        <InspectorField label="Button target">
          <select
            value={c.ctaPrimaryHref || "#register"}
            onChange={(e) => set({ ctaPrimaryHref: e.target.value })}
            className={inputCls}
          >
            <option value="#register">Registration form</option>
            <option value="#about">Jump to About</option>
            <option value="#steps">Jump to Steps</option>
            <option value="#faq">Jump to FAQ</option>
            <option value="#sky">Jump to Sky</option>
          </select>
        </InspectorField>
        <InspectorField label="Secondary button">
          <Input
            value={c.ctaSecondary || ""}
            onChange={(e) => set({ ctaSecondary: e.target.value })}
            className="bg-white"
          />
        </InspectorField>
        <InspectorField label="Target">
          <select
            value={c.ctaSecondaryHref || "#about"}
            onChange={(e) => set({ ctaSecondaryHref: e.target.value })}
            className={inputCls}
          >
            <option value="#about">Jump to About</option>
            <option value="#register">Registration form</option>
            <option value="#steps">Jump to Steps</option>
            <option value="#faq">Jump to FAQ</option>
            <option value="#sky">Jump to Sky</option>
          </select>
        </InspectorField>
      </div>

      {showImage && (
        <InspectorField label="Artwork">
          <div className="grid grid-cols-4 gap-1.5">
            {TEMPLATE_IMAGES.slice(0, 8).map((img) => (
              <button
                key={img.name}
                type="button"
                title={img.name}
                onClick={() => set({ image: img.src })}
                className={cn(
                  "overflow-hidden rounded-lg border transition",
                  c.image === img.src
                    ? "ring-2 ring-[var(--teal)] ring-offset-1"
                    : "border-[var(--line)] hover:opacity-85",
                )}
              >
                <img src={img.src} alt={img.name} className="h-12 w-full object-cover" />
              </button>
            ))}
          </div>
        </InspectorField>
      )}

      {showStats && (
        <div>
          <span className="mb-1.5 block font-mono text-[9.5px] uppercase tracking-[.18em] text-[var(--muted)]">
            Stats
          </span>
          <div className="space-y-1.5">
            {(c.stats || []).map((stat, i) => (
              <div key={i} className="flex gap-1.5">
                <Input
                  value={stat.value}
                  onChange={(e) =>
                    set({
                      stats: (c.stats || []).map((s, j) =>
                        j === i ? { ...s, value: e.target.value } : s,
                      ),
                    })
                  }
                  className="w-20 bg-white"
                  placeholder="5"
                />
                <Input
                  value={stat.label}
                  onChange={(e) =>
                    set({
                      stats: (c.stats || []).map((s, j) =>
                        j === i ? { ...s, label: e.target.value } : s,
                      ),
                    })
                  }
                  className="flex-1 bg-white"
                  placeholder="traditions in one engine"
                />
                <button
                  type="button"
                  aria-label="Remove stat"
                  onClick={() =>
                    set({ stats: (c.stats || []).filter((_, j) => j !== i) })
                  }
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)]"
                >
                  <Eraser className="size-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                set({ stats: [...(c.stats || []), { value: "", label: "" }] })
              }
              className="flex items-center gap-1 text-[11px] font-medium text-[var(--teal-dark)]"
            >
              <Plus className="size-3.5" /> Add stat
            </button>
          </div>
        </div>
      )}

      {showItems && (
        <div>
          <span className="mb-1.5 block font-mono text-[9.5px] uppercase tracking-[.18em] text-[var(--muted)]">
            Cards / rows
          </span>
          <div className="space-y-2">
            {(c.items || []).map((item, i) => (
              <div
                key={i}
                className="space-y-1.5 rounded-xl border border-[var(--line-soft)] bg-white/80 p-2.5"
              >
                <div className="flex items-center gap-1.5">
                  {section.type === "bento" && (
                    <Input
                      value={item.num || ""}
                      onChange={(e) =>
                        set({
                          items: (c.items || []).map((it, j) =>
                            j === i ? { ...it, num: e.target.value } : it,
                          ),
                        })
                      }
                      className="w-14 shrink-0 bg-white"
                      placeholder="01"
                    />
                  )}
                  <Input
                    value={item.title}
                    onChange={(e) =>
                      set({
                        items: (c.items || []).map((it, j) =>
                          j === i ? { ...it, title: e.target.value } : it,
                        ),
                      })
                    }
                      className="flex-1 bg-white"
                      placeholder="Title"
                    />
                  <button
                    type="button"
                    aria-label="Remove item"
                    onClick={() =>
                      set({ items: (c.items || []).filter((_, j) => j !== i) })
                    }
                    className="grid size-8 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                <Textarea
                  rows={2}
                  value={item.body}
                  onChange={(e) =>
                    set({
                      items: (c.items || []).map((it, j) =>
                        j === i ? { ...it, body: e.target.value } : it,
                      ),
                    })
                  }
                  className="bg-white"
                  placeholder="Description…"
                />
                {(section.type === "showcase" || section.type === "features") && (
                  <Input
                    value={item.tag || ""}
                    onChange={(e) =>
                      set({
                        items: (c.items || []).map((it, j) =>
                          j === i ? { ...it, tag: e.target.value } : it,
                        ),
                      })
                    }
                    className="bg-white"
                    placeholder={section.type === "showcase" ? "Tag (e.g. /sun.webp)" : "Tag / tone (mint, coral, sage, lilac)"}
                  />
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                set({
                  items: [
                    ...(c.items || []),
                    { title: "New card", body: "Describe this part…" },
                  ],
                })
              }
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--line-strong)] py-2 text-[11px] font-medium text-[var(--muted)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
            >
              <Plus className="size-3.5" /> Add card
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
