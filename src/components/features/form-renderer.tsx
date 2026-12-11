"use client";
import type { FormField } from "@/lib/types";
import { Field, Input, Select, Textarea } from "@/components/ui/primitives";
import { validateEmail, validatePhone } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { apiUrl } from "@/lib/api-base";

export function isFieldVisible(
  field: FormField,
  values: Record<string, string | string[]>,
) {
  if (!field.conditions?.length) return true;
  return field.conditions.every((condition) => {
    if (!condition.field) return true;
    const raw = values[condition.field];
    const text = Array.isArray(raw) ? raw.join(", ") : String(raw || "");
    if (condition.operator === "Equals") return text === condition.value;
    if (condition.operator === "Does not equal") return text !== condition.value;
    return text.trim() === "";
  });
}

export function FormRenderer({
  fields,
  values,
  errors,
  onChange,
}: {
  fields: FormField[];
  values: Record<string, string | string[]>;
  errors: Record<string, string>;
  onChange: (id: string, value: string | string[]) => void;
}) {
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const visible = fields.filter((f) => isFieldVisible(f, values));
  async function uploadFile(fieldId: string, file: File | undefined) {
    if (!file) return;
    setUploadErrors((e) => ({ ...e, [fieldId]: "" }));
    const body = new FormData();
    body.append("file", file);
    try {
      const res = await fetch(apiUrl("/api/uploads"), { method: "POST", credentials: "include", body });
      if (!res.ok) throw new Error("upload failed");
      const data = (await res.json()) as { url: string };
      onChange(fieldId, data.url);
    } catch {
      setUploadErrors((e) => ({ ...e, [fieldId]: "Upload failed — try a smaller PDF/image (max 5 MB)." }));
      onChange(fieldId, "");
    }
  }
  return (
    <div className="grid gap-x-4 sm:grid-cols-2">
      {visible.map((field) => {
        const value = values[field.id] || "";
        const error = errors[field.id];
        const wide =
          field.width === "full" ||
          (field.width !== "half" &&
            (field.type === "LONG" ||
              field.type === "CHECKBOX" ||
              field.type === "RADIO"));
        return (
          <Field
            key={field.id}
            label={field.label}
            required={field.required}
            error={error}
            hint={!error ? field.helpText : undefined}
            className={wide ? "sm:col-span-2" : undefined}
          >
            {field.type === "LONG" ? (
              <Textarea
                value={String(value)}
                placeholder={field.placeholder}
                onChange={(e) => onChange(field.id, e.target.value)}
                aria-invalid={!!error}
              />
            ) : field.type === "FILE" ? (
              <div>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt"
                  className="min-h-11 w-full rounded-xl border border-dashed border-[var(--line-strong)] bg-[#f6f6f4] px-3 py-2 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-[var(--lime)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[#1b1b1b]"
                  onChange={(e) => void uploadFile(field.id, e.target.files?.[0])}
                  aria-invalid={!!error || !!uploadErrors[field.id]}
                />
                {uploadErrors[field.id] ? (
                  <p className="mt-1 text-[11px] text-[var(--danger)]">{uploadErrors[field.id]}</p>
                ) : value ? (
                  <p className="mt-1 truncate text-[11px] text-[var(--muted)]">Uploaded: {String(value).split("/").pop()}</p>
                ) : (
                  <p className="mt-1 text-[11px] text-[var(--muted)]">PDF, PNG, JPG, WebP, or TXT up to 5 MB.</p>
                )}
              </div>
            ) : field.type === "DROPDOWN" ? (
              <Select
                value={String(value)}
                onChange={(e) => onChange(field.id, e.target.value)}
                aria-invalid={!!error}
                className="w-full"
              >
                <option value="">{field.placeholder || "Select an option"}</option>
                {(field.options ?? []).map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </Select>
            ) : field.type === "RADIO" || field.type === "CHECKBOX" ? (
              <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1">
                {(field.options ?? []).map((option) => {
                  const selected =
                    field.type === "CHECKBOX"
                      ? Array.isArray(value) && value.includes(option)
                      : value === option;
                  return (
                    <label
                      key={option}
                      className="flex min-h-11 items-center gap-2 text-xs text-[var(--muted)]"
                    >
                      <input
                        className={cn(
                          "size-4 accent-[var(--teal-dark)]",
                          field.type === "RADIO" && "rounded-full",
                        )}
                        type={field.type === "CHECKBOX" ? "checkbox" : "radio"}
                        name={field.id}
                        checked={selected}
                        onChange={() => {
                          if (field.type === "CHECKBOX") {
                            const current = Array.isArray(value) ? value : [];
                            onChange(
                              field.id,
                              selected
                                ? current.filter((v) => v !== option)
                                : [...current, option],
                            );
                          } else onChange(field.id, option);
                        }}
                      />
                      {option}
                    </label>
                  );
                })}
              </div>
            ) : (
              <Input
                type={
                  field.type === "EMAIL"
                    ? "email"
                    : field.type === "PHONE"
                      ? "tel"
                      : field.type === "NUMBER"
                        ? "number"
                        : field.type === "DATE"
                          ? "date"
                          : "text"
                }
                placeholder={
                  field.placeholder ||
                  (field.type === "DATE" ? undefined : `Enter ${field.label.toLowerCase()}`)
                }
                value={String(value)}
                onChange={(e) => onChange(field.id, e.target.value)}
                aria-invalid={!!error}
                min={field.minValue}
                max={field.maxValue}
                minLength={field.minLength}
                maxLength={field.maxLength}
              />
            )}
          </Field>
        );
      })}
    </div>
  );
}

export function validateAnswers(
  fields: FormField[],
  values: Record<string, string | string[]>,
) {
  const errors: Record<string, string> = {};
  fields
    .filter((f) => isFieldVisible(f, values))
    .forEach((field) => {
      const value = values[field.id];
      const empty = Array.isArray(value)
        ? value.length === 0
        : !String(value || "").trim();
      if (field.required && empty)
        errors[field.id] = `${field.label} is required.`;
      else if (!empty) {
        const text = Array.isArray(value) ? value.join(", ") : String(value);
        if (field.type === "EMAIL" && !validateEmail(text))
          errors[field.id] = "Enter a valid email address.";
        if (field.type === "PHONE" && !validatePhone(text))
          errors[field.id] = "Enter a valid phone number.";
        if (field.minLength && text.length < field.minLength)
          errors[field.id] = `Use at least ${field.minLength} characters.`;
        if (field.maxLength && text.length > field.maxLength)
          errors[field.id] = `Use no more than ${field.maxLength} characters.`;
        if (field.type === "NUMBER" && Number.isNaN(Number(text))) {
          errors[field.id] = "Enter a number.";
        } else if (
          field.type === "NUMBER" &&
          field.minValue != null &&
          Number(text) < field.minValue
        )
          errors[field.id] = `Minimum value is ${field.minValue}.`;
        if (
          field.type === "NUMBER" &&
          field.maxValue != null &&
          Number(text) > field.maxValue
        )
          errors[field.id] = `Maximum value is ${field.maxValue}.`;
      }
    });
  return errors;
}
