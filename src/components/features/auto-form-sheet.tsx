"use client";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Sparkles, Star } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/primitives";
import { generateFieldsFromPrompt, type GeneratedField } from "@/lib/form-ai";
import type { EventItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const PRESETS: { label: string; prompt: string }[] = [
  { label: "Quick signup", prompt: "" },
  {
    label: "Detailed",
    prompt: "Detailed registration: company or job title, sessions you are excited for, what do you hope to learn, dietary requirements, accessibility needs, how did you hear about us",
  },
  {
    label: "Food & accessibility",
    prompt: "Event with food and drinks: dietary requirements, allergies, accessibility needs, emergency contact",
  },
  {
    label: "Lead capture",
    prompt: "Capture leads: company, job title, phone number, how did you hear about us, portfolio or LinkedIn",
  },
];

/**
 * SH05+ — Auto form builder (plan F-01 spirit: PromptBar → ApprovalSheet).
 * Generates field proposals from a plain-language brief; nothing is added
 * until the organizer approves the list.
 */
export function AutoFormSheet({
  event,
  open,
  onClose,
  onApply,
}: {
  event: Pick<EventItem, "name" | "category" | "description" | "tickets">;
  open: boolean;
  onClose: () => void;
  onApply: (fields: GeneratedField[], mode: "append" | "replace") => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [proposals, setProposals] = useState<GeneratedField[]>([]);
  const [included, setIncluded] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<"append" | "replace">("append");
  const [generated, setGenerated] = useState(false);

  const selected = useMemo(
    () => proposals.filter((p) => included.has(p.key)),
    [proposals, included],
  );

  function generate(text: string) {
    const fields = generateFieldsFromPrompt(text, event);
    setProposals(fields);
    setIncluded(new Set(fields.map((f) => f.key)));
    setGenerated(true);
  }

  function toggle(key: string) {
    setIncluded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Auto-build form"
      description="Describe your event in a sentence — we’ll draft the questions. You approve before anything is added."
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
                {m === "append" ? "Add to form" : "Replace form"}
              </button>
            ))}
          </div>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="dark"
            icon={<Sparkles className="size-4" />}
            disabled={!selected.length}
            onClick={() => {
              onApply(selected, mode);
              onClose();
            }}
          >
            {mode === "append" ? `Add ${selected.length} fields` : `Replace with ${selected.length} fields`}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              onClick={() => {
                setPrompt(preset.prompt);
                generate(preset.prompt);
              }}
              className="rounded-full border border-[var(--line)] bg-white px-3 py-1.5 text-[11px] font-medium transition hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="ds-search !items-start !rounded-2xl">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--teal-dark)]" />
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            placeholder="e.g. A design conference with workshops, vegan catering options and step-free access…"
            className="min-w-0 flex-1 resize-none bg-transparent text-[12.5px] outline-none"
          />
          <button
            onClick={() => generate(prompt)}
            className="ds-btn-dark shrink-0 !px-3.5 !py-1.5"
          >
            Generate
          </button>
        </div>

        {generated && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="mb-2 flex items-center justify-between text-[11px] text-[var(--muted)]">
              <span>
                <b className="font-medium text-[#1b1b1b]">
                  {proposals.length} questions drafted
                </b>{" "}
                · {selected.length} selected
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[.14em]">
                Review before applying
              </span>
            </p>
            <div className="space-y-1.5">
              {proposals.map((proposal, i) => {
                const on = included.has(proposal.key);
                return (
                  <motion.label
                    key={proposal.key}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: on ? 1 : 0.45, x: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.25 }}
                    className="flex cursor-pointer items-center gap-2.5 rounded-2xl bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(27,27,27,.04)]"
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggle(proposal.key)}
                      className="size-4 shrink-0 accent-[var(--teal-dark)]"
                    />
                    <input
                      value={proposal.label}
                      onChange={(e) =>
                        setProposals((list) =>
                          list.map((p) =>
                            p.key === proposal.key
                              ? { ...p, label: e.target.value }
                              : p,
                          ),
                        )
                      }
                      className="min-w-0 flex-1 bg-transparent text-[12.5px] font-medium outline-none"
                    />
                    <span className="hidden rounded-full bg-[#f1f9c4] px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[.1em] text-[#3f5210] sm:block">
                      {proposal.type}
                    </span>
                    <button
                      type="button"
                      aria-label={`Toggle required for ${proposal.label}`}
                      onClick={(e) => {
                        e.preventDefault();
                        setProposals((list) =>
                          list.map((p) =>
                            p.key === proposal.key
                              ? { ...p, required: !p.required }
                              : p,
                          ),
                        );
                      }}
                      className="shrink-0"
                    >
                      <Star
                        className={cn(
                          "size-4",
                          proposal.required
                            ? "fill-[#e2a83c] text-[#e2a83c]"
                            : "text-[#cfcfca]",
                        )}
                      />
                    </button>
                    <span className="hidden w-[150px] shrink-0 truncate text-right text-[9.5px] text-[var(--muted)] lg:block">
                      {proposal.reason}
                    </span>
                  </motion.label>
                );
              })}
            </div>
            <p className="mt-2 text-[10.5px] text-[var(--muted)]">
              Tick what you need, star the required ones, edit any label — then
              apply. Fields save to the database like any other edit.
            </p>
          </motion.div>
        )}
      </div>
    </BottomSheet>
  );
}
