"use client";
import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { BookmarkPlus, Check, LayoutTemplate, Trash2 } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button, Field, Input } from "@/components/ui/primitives";
import {
  deleteTemplateNow,
  listTemplates,
  saveTemplateNow,
  type SavedTemplate,
  type TemplateKind,
} from "@/lib/templates";
import { useToast } from "@/components/ui/feedback";
import { cn } from "@/lib/utils";

/**
 * Template library sheet — save the current landing page / form as a
 * reusable template, or apply a saved one (append or replace).
 */
export function TemplateLibrarySheet({
  kind,
  open,
  onClose,
  getPayload,
  onApply,
}: {
  kind: TemplateKind;
  open: boolean;
  onClose: () => void;
  getPayload: () => import("@/lib/types").PageSection[] | import("@/lib/types").FormField[];
  onApply: (payload: import("@/lib/types").PageSection[] | import("@/lib/types").FormField[], mode: "append" | "replace") => void;
}) {
  const toast = useToast();
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"append" | "replace">("append");
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    setTemplates(await listTemplates(kind));
    setLoading(false);
  }, [kind]);

  useEffect(() => {
    if (open) void refresh();
  }, [open, refresh]);

  async function save() {
    if (name.trim().length < 2) return;
    try {
      const t = await saveTemplateNow(kind, name.trim(), "", getPayload());
      toast(`Template “${t.name}” saved`);
      setName("");
      void refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not save template");
    }
  }

  async function remove(template: SavedTemplate) {
    try {
      await deleteTemplateNow(template);
    } catch (err) {
      toast(err instanceof Error ? err.message : "Could not delete template");
      return;
    }
    setTemplates((list) => list.filter((t) => t.id !== template.id));
    toast("Template deleted");
  }

  const noun = kind === "landing" ? "landing page" : "form";

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`${kind === "landing" ? "Landing page" : "Form"} templates`}
      description="Save this design as a reusable template, or apply a saved one."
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
                {m === "append" ? "Add" : "Replace"}
              </button>
            ))}
          </div>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(27,27,27,.04)]">
          <p className="mb-2 flex items-center gap-2 text-[12.5px] font-medium">
            <BookmarkPlus className="size-4 text-[var(--teal-dark)]" />
            Save current {noun} as template
          </p>
          <div className="flex gap-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`e.g. My ${kind === "landing" ? "cosmic launch" : "conference"} ${noun}`}
              className="flex-1"
            />
            <Button
              variant="dark"
              disabled={name.trim().length < 2}
              onClick={() => void save()}
            >
              Save
            </Button>
          </div>
          <p className="mt-2 text-[10.5px] text-[var(--muted)]">
            Stored in your organization’s database — reuse it on any event.
          </p>
        </div>

        <div>
          <p className="mb-2 font-mono text-[9px] uppercase tracking-[.18em] text-[var(--muted)]">
            Saved templates ({templates.length})
          </p>
          {loading ? (
            <p className="py-8 text-center text-[11.5px] text-[var(--muted)]">
              Loading templates…
            </p>
          ) : templates.length ? (
            <div className="space-y-1.5">
              {templates.map((template, i) => (
                <motion.div
                  key={template.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.25 }}
                  className="flex items-center gap-2.5 rounded-2xl bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(27,27,27,.04)]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#111111] text-white">
                    <LayoutTemplate className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[12.5px] font-medium">
                      {template.name}
                    </b>
                    <span className="block text-[10px] text-[var(--muted)]">
                      {Array.isArray(template.payload)
                        ? template.payload.length
                        : 0}{" "}
                      {kind === "landing" ? "sections" : "fields"}
                      {template.description ? ` · ${template.description}` : ""}
                    </span>
                  </span>
                  <button
                    className="ds-btn-dark !px-3 !py-1.5"
                    onClick={() => {
                      onApply(template.payload as never, mode);
                      onClose();
                    }}
                  >
                    <Check className="size-3.5" /> Apply
                  </button>
                  <button
                    aria-label={`Delete template ${template.name}`}
                    onClick={() => void remove(template)}
                    className="grid size-8 shrink-0 place-items-center rounded-full text-[var(--muted)] transition hover:bg-[#f6cfc4] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[var(--line-strong)] px-4 py-8 text-center">
              <LayoutTemplate className="mx-auto size-5 text-[var(--muted)]" />
              <p className="mt-2 text-[12px] font-medium">No saved templates yet</p>
              <p className="mt-1 text-[11px] text-[var(--muted)]">
                Design a {noun} you like, then save it above — it will appear
                here and in the create-event wizard.
              </p>
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
