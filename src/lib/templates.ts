import type { FormField, PageSection } from "./types";
import { apiUrl } from "./api-base";

export type TemplateKind = "landing" | "form";
export interface SavedTemplate<T = PageSection[] | FormField[]> {
  id: string;
  kind: TemplateKind;
  name: string;
  description: string;
  payload: T;
  createdAt: string;
}

const LOCAL_KEY = "gatherly_templates_v1";
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

function loadLocal(): SavedTemplate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as SavedTemplate[]) : [];
  } catch {
    return [];
  }
}
function saveLocal(list: SavedTemplate[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export async function listTemplates(
  kind: TemplateKind,
): Promise<SavedTemplate[]> {
  try {
    const res = await fetch(apiUrl(`/api/templates?kind=${kind}`), {
      credentials: "include",
    });
    if (!res.ok) throw new Error("unauthorized");
    const data = (await res.json()) as {
      landing: SavedTemplate<PageSection[]>[];
      form: SavedTemplate<FormField[]>[];
    };
    return (kind === "landing" ? data.landing : data.form) || [];
  } catch {
    if (!DEMO_MODE) return [];
    return loadLocal().filter((t) => t.kind === kind);
  }
}

export async function saveTemplateNow(
  kind: TemplateKind,
  name: string,
  description: string,
  payload: PageSection[] | FormField[],
): Promise<SavedTemplate> {
  try {
    const res = await fetch(apiUrl("/api/templates"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, name, description, payload }),
    });
    if (!res.ok) throw new Error("failed");
    const data = (await res.json()) as { template: { id: string } };
    return {
      id: data.template.id,
      kind,
      name,
      description,
      payload: payload as never,
      createdAt: new Date().toISOString(),
    };
  } catch {
    if (!DEMO_MODE) throw new Error("Template could not be saved to the server.");
    const template: SavedTemplate = {
      id: `local_${Date.now()}`,
      kind,
      name,
      description,
      payload: payload as never,
      createdAt: new Date().toISOString(),
    };
    saveLocal([...loadLocal(), template]);
    return template;
  }
}

export async function deleteTemplateNow(
  template: SavedTemplate,
): Promise<void> {
  if (template.id.startsWith("local_")) {
    saveLocal(loadLocal().filter((t) => t.id !== template.id));
    return;
  }
  const res = await fetch(apiUrl(`/api/templates/${template.id}?kind=${template.kind}`), {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error("Template could not be deleted from the server.");
}
