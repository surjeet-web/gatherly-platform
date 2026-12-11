"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Sparkles } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/primitives";
import { AUTO_STYLES, buildTemplateSections } from "@/lib/landing-ai";
import type { EventItem, PageSection } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Auto-build landing page (plan-adjacent F-01/F-02): generate a full
 * Cosmic-template page from the event + a one-line brief, review the
 * section list, then append or replace. Every generated string is
 * editable section content afterwards.
 */
export function AutoLandingSheet({
  event,
  open,
  onClose,
  onApply,
}: {
  event: Pick<
    EventItem,
    "id" | "name" | "category" | "description" | "date" | "venue" | "organizerName" | "tickets"
  >;
  open: boolean;
  onClose: () => void;
  onApply: (sections: PageSection[], mode: "append" | "replace") => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<(typeof AUTO_STYLES)[number]["id"]>("cosmic");
  const [generated, setGenerated] = useState<PageSection[]>([]);
  const [mode, setMode] = useState<"append" | "replace">("append");

  function generate() {
    setGenerated(buildTemplateSections(event, prompt, style));
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Auto-build landing page"
      description="We’ll draft a full Cosmic-template page from your event. Every heading, button and card stays editable."
      detent="large"
      footer={
        <>
          <div className="mr-auto flex items-center gap-1 rounded-full bg-[#ececec] p-1 text-[11px]">
            {(["append", "replace"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "rounded-full px-3 py-1.5 capitalize transition",
                  mode === m
                    ? "bg-[#111111] text-white"
                    : "text-[var(--muted)] hover:text-[#1b1b1b]",
                )}
              >
                {m === "append" ? "Add sections" : "Replace page"}
              </button>
            ))}
          </div>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="dark"
            icon={<Sparkles className="size-4" />}
            disabled={!generated.length}
            onClick={() => {
              onApply(generated, mode);
              onClose();
            }}
          >
            {mode === "append"
              ? `Add ${generated.length} sections`
              : `Replace with ${generated.length} sections`}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {AUTO_STYLES.map((s) => (
            <button
              key={s.id}
              onClick={() => setStyle(s.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[11px] font-medium transition",
                style === s.id
                  ? "border-[#111111] bg-[#111111] text-white"
                  : "border-[var(--line)] bg-white text-[var(--muted)] hover:text-[#1b1b1b]",
              )}
              title={s.blurb}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="ds-search !items-start !rounded-2xl">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--teal-dark)]" />
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            placeholder="Optional brief — e.g. warm and welcoming, emphasise the workshops and after-party…"
            className="min-w-0 flex-1 resize-none bg-transparent text-[12.5px] outline-none"
          />
          <button onClick={generate} className="ds-btn-dark shrink-0 !px-3.5 !py-1.5">
            Generate
          </button>
        </div>

        {!!generated.length && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="mb-2 text-[11px] text-[var(--muted)]">
              <b className="font-medium text-[#1b1b1b]">{generated.length} sections drafted</b>{" "}
              — Hero · Engine · Bento · Features · Steps · CTA. Click any section
              in the builder afterwards to edit its words, buttons, stats and artwork.
            </p>
            <div className="space-y-1.5">
              {generated.map((section, i) => (
                <motion.div
                  key={section.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.25 }}
                  className="flex items-center gap-2.5 rounded-2xl bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(27,27,27,.04)]"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#111111] font-mono text-[9px] text-white">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[12.5px] font-medium">{section.title}</b>
                    <span className="block font-mono text-[9px] uppercase tracking-[.12em] text-[var(--muted)]">
                      template · {section.type}
                    </span>
                  </span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </BottomSheet>
  );
}
