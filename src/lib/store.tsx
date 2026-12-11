"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { seedState } from "./seed";
import type { EventItem, PlatformState, Registration } from "./types";
import {
  dbEventToEventItem,
  dbRegistrationToRegistration,
  eventItemToCreate,
  eventItemToPatch,
  registrationsFromDbEvent,
  type DbEvent,
} from "./api-map";
import { slugify, uid } from "./utils";
import { apiUrl } from "./api-base";

type NewEvent = Omit<EventItem, "id" | "organizationId" | "createdAt">;
export interface SignupInput {
  name: string;
  email: string;
  password: string;
  organizationName?: string;
  phone?: string;
  description?: string;
}
interface StoreValue {
  state: PlatformState;
  hydrated: boolean;
  apiMode: boolean;
  login: (email: string, password?: string) => Promise<boolean>;
  logout: () => void;
  signup: (input: SignupInput) => Promise<boolean>;
  createEvent: (event: NewEvent) => Promise<EventItem>;
  updateEvent: (id: string, patch: Partial<EventItem>) => void;
  deleteEvent: (id: string) => void;
  register: (
    eventId: string,
    ticketId: string,
    values: Record<string, string | string[]>,
    consent?: boolean,
  ) => Promise<Registration>;
  markNotificationsRead: () => void;
  toggleOrganization: (id: string) => void;
  takeDownEvent: (id: string) => void;
  updateOrganization: (input: Partial<PlatformState["organization"]>) => Promise<boolean>;
}
const StoreContext = createContext<StoreValue | null>(null);
const STORAGE_KEY = "gatherly_platform_v4";
/** Local demo fallback is opt-in. Production fails closed: no seed workspace,
 * no locally-invented sessions or registrations when the API is unreachable. */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
export function notifySyncError(message: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("gatherly:sync-error", { detail: message }));
  }
}

async function api(path: string, init?: RequestInit) {
  return fetch(apiUrl(path), {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

function isDbId(id: string) {
  return !id.startsWith("evt_") && !id.startsWith("org_");
}

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PlatformState>(seedState);
  const [hydrated, setHydrated] = useState(false);
  const [apiMode, setApiMode] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const apiModeRef = useRef(false);
  const timersRef = useRef<Map<string, number>>(new Map());
  const flushingRef = useRef<Set<string>>(new Set());
  const retriesRef = useRef<Map<string, number>>(new Map());
  const pendingRef = useRef<Map<string, Partial<EventItem>>>(new Map());

  const hydrateFromApi = useCallback(async () => {
    const [meRes, eventsRes] = await Promise.all([
      api("/api/me"),
      api("/api/events"),
    ]);
    if (!meRes.ok || !eventsRes.ok) throw new Error("UNAUTHENTICATED");
    const me = (await meRes.json()) as {
      user: { id: string; name: string; email: string; role: "ORGANIZER" | "ADMIN" };
      organization: PlatformState["organization"];
    };
    const { events } = (await eventsRes.json()) as { events: DbEvent[] };
    const mapped = events.map((e) => dbEventToEventItem(e));
    const registrations = events.flatMap(registrationsFromDbEvent);
    let organizations = stateRef.current.organizations;
    let reports = stateRef.current.reports;
    if (me.user.role === "ADMIN") {
      try {
        const overviewRes = await api("/api/admin/overview");
        if (overviewRes.ok) {
          const overview = (await overviewRes.json()) as {
            organizations: PlatformState["organizations"];
            reports: PlatformState["reports"];
          };
          organizations = overview.organizations;
          reports = overview.reports;
        }
      } catch {
        /* keep local admin data */
      }
    }
    apiModeRef.current = true;
    setApiMode(true);
    setState((s) => ({
      ...s,
      authenticated: true,
      user: {
        id: me.user.id,
        name: me.user.name,
        email: me.user.email,
        role: me.user.role,
        organizationId: me.organization.id,
      },
      organization: {
        id: me.organization.id,
        name: me.organization.name,
        email: me.organization.email,
        phone: me.organization.phone || "",
        description: me.organization.description || "",
        logo: me.organization.logo || undefined,
        active: me.organization.active,
      },
      events: mapped,
      notifications: [],
      registrations,
      organizations,
      reports,
    }));
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await hydrateFromApi();
      } catch {
        if (!DEMO_MODE) {
          if (!cancelled) setHydrated(true);
          return;
        }
        try {
          const stored = localStorage.getItem(STORAGE_KEY);
          if (stored && !cancelled) {
            const parsed = JSON.parse(stored) as PlatformState;
            setState({ ...parsed, authenticated: true });
          } else if (!cancelled) {
            // Explicit demo mode: the seed workspace is the demo session.
            setState((s) => ({ ...s, authenticated: true }));
          }
        } catch {
          if (!cancelled) setState((s) => ({ ...s, authenticated: true }));
        }
      }
      if (!cancelled) setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrateFromApi]);

  useEffect(() => {
    if (hydrated && !apiMode)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, hydrated, apiMode]);

  const flushSync = useCallback(async (id: string) => {
    if (flushingRef.current.has(id)) {
      // A flush is already in flight — retry once it settles.
      window.setTimeout(() => void flushSync(id), 800);
      return;
    }
    const patch = pendingRef.current.get(id);
    pendingRef.current.delete(id);
    if (!patch || !apiModeRef.current || !isDbId(id)) return;
    const current = stateRef.current.events.find((e) => e.id === id);
    if (!current) return;
    flushingRef.current.add(id);
    try {
      const scalar = eventItemToPatch(patch);
      if (Object.keys(scalar).length) {
        const res = await api(`/api/events/${id}`, {
          method: "PATCH",
          body: JSON.stringify(scalar),
        });
        if (!res.ok) throw new Error(`PATCH ${res.status}`);
      }
      const builderKeys = [
        "fields", "sections", "tickets", "label", "type", "required", "options",
        "minLength", "maxLength", "minValue", "maxValue", "placeholder", "helpText",
        "width", "conditions", "minNumber", "maxNumber", "title", "content",
        "visible", "position", "capacity", "name", "description",
      ];
      const touchesBuilder =
        patch.fields ||
        patch.sections ||
        patch.tickets ||
        Object.keys(patch).some((k) => builderKeys.includes(k));
      if (touchesBuilder) {
        const res = await api(`/api/events/${id}/builder`, {
          method: "PUT",
          body: JSON.stringify({
            fields: current.fields,
            sections: current.sections,
            tickets: current.tickets,
          }),
        });
        if (!res.ok) throw new Error(`PUT ${res.status}`);
      }
      retriesRef.current.delete(id);
    } catch {
      const tries = (retriesRef.current.get(id) || 0) + 1;
      if (tries <= 2) {
        retriesRef.current.set(id, tries);
        pendingRef.current.set(id, {
          ...(pendingRef.current.get(id) || {}),
          ...patch,
        });
        window.setTimeout(() => void flushSync(id), 900);
      } else {
        retriesRef.current.delete(id);
        pendingRef.current.set(id, { ...(pendingRef.current.get(id) || {}), ...patch });
        notifySyncError("Some changes could not be saved to the server. They will keep retrying — do not close this tab.");
        timersRef.current.set(id, window.setTimeout(() => { timersRef.current.delete(id); void flushSync(id); }, 15_000));
      }
    } finally {
      flushingRef.current.delete(id);
    }
  }, []);

  const scheduleSync = useCallback(
    (id: string, patch: Partial<EventItem>) => {
      pendingRef.current.set(id, {
        ...(pendingRef.current.get(id) || {}),
        ...patch,
      });
      const existing = timersRef.current.get(id);
      if (existing) window.clearTimeout(existing);
      timersRef.current.set(
        id,
        window.setTimeout(() => {
          timersRef.current.delete(id);
          void flushSync(id);
        }, 700),
      );
    },
    [flushSync],
  );

  const login = useCallback(
    async (email: string, password?: string) => {
      try {
        const res = await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password: password || "" }),
        });
        if (!res.ok) return false;
        await hydrateFromApi();
        return true;
      } catch {
        if (!DEMO_MODE) return false;
        setState((s) => ({ ...s, authenticated: true, user: { ...s.user, email } }));
        return true;
      }
    },
    [hydrateFromApi],
  );

  const logout = useCallback(() => {
    void api("/api/auth/logout", { method: "POST" }).catch(() => {});
    apiModeRef.current = false;
    setApiMode(false);
    setState((s) => ({ ...s, authenticated: false }));
  }, []);

  const signup = useCallback(
    async (input: SignupInput) => {
      try {
        const res = await api("/api/auth/signup", {
          method: "POST",
          body: JSON.stringify({
            organizationName: input.organizationName || input.name,
            name: input.name,
            email: input.email,
            phone: input.phone,
            description: input.description,
            password: input.password,
          }),
        });
        if (!res.ok) return false;
        try {
          await hydrateFromApi();
        } catch {
          setState((s) => ({
            ...s,
            authenticated: true,
            organization: {
              ...s.organization,
              name: input.organizationName || input.name,
              email: input.email,
            },
            user: { ...s.user, name: input.name, email: input.email },
          }));
        }
        return true;
      } catch {
        if (!DEMO_MODE) return false;
        setState((s) => ({
          ...s,
          authenticated: true,
          organization: { ...s.organization, name: input.name, email: input.email },
          user: { ...s.user, name: input.name, email: input.email },
        }));
        return true;
      }
    },
    [hydrateFromApi],
  );

  const createEvent = useCallback(
    async (input: NewEvent): Promise<EventItem> => {
      const local: EventItem = {
        ...input,
        id: uid("evt"),
        organizationId: "org_lumina",
        slug: `${slugify(input.name)}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
      };
      {
        try {
          const res = await api("/api/events", {
            method: "POST",
            body: JSON.stringify(eventItemToCreate(local)),
          });
          if (res.ok) {
            const { event } = (await res.json()) as { event: DbEvent };
            const mapped = dbEventToEventItem({
              ...event,
              sections: input.sections.map((s, i) => ({
                id: s.id,
                type: s.type,
                title: s.title,
                content: s.content,
                visible: s.visible,
                position: i,
              })),
              fields: input.fields.map((f, i) => ({
                id: f.id,
                label: f.label,
                type: f.type,
                required: f.required,
                options: JSON.stringify(f.options),
                minLength: f.minLength ?? null,
                maxLength: f.maxLength ?? null,
                minNumber: f.minValue ?? null,
                maxNumber: f.maxValue ?? null,
                position: i,
              })),
              tickets: input.tickets.map((t, i) => ({
                id: t.id,
                name: t.name,
                description: t.description,
                capacity: t.capacity,
                position: i,
              })),
            });
            // Sync wizard-built sections/fields/tickets into the DB rows.
            const builderRes = await api(`/api/events/${mapped.id}/builder`, {
              method: "PUT",
              body: JSON.stringify({
                fields: input.fields,
                sections: input.sections,
                tickets: input.tickets,
              }),
            });
            if (!builderRes.ok) throw new Error(`builder sync failed: ${builderRes.status}`);
            apiModeRef.current = true;
            setApiMode(true);
            setState((s) => ({ ...s, events: [mapped, ...s.events] }));
            return mapped;
          }
        } catch {
          /* fall through to local only in demo mode */
        }
      }
      if (!DEMO_MODE) {
        throw new Error("Could not create the event on the server. Please sign in and try again.");
      }
      setState((s) => ({ ...s, events: [local, ...s.events] }));
      return local;
    },
    [],
  );

  const updateEvent = useCallback(
    (id: string, patch: Partial<EventItem>) => {
      setState((s) => ({
        ...s,
        events: s.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
      }));
      scheduleSync(id, patch);
    },
    [scheduleSync],
  );

  const deleteEvent = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      events: s.events.filter((e) => e.id !== id),
      registrations: s.registrations.filter((r) => r.eventId !== id),
    }));
    if (apiModeRef.current && isDbId(id)) {
      void api(`/api/events/${id}`, { method: "DELETE" })
        .then((res) => { if (!res.ok) notifySyncError("Event could not be deleted on the server."); })
        .catch(() => notifySyncError("Event could not be deleted on the server."));
    }
  }, []);

  const register = useCallback(
    async (
      eventId: string,
      ticketId: string,
      values: Record<string, string | string[]>,
      consent = true,
    ): Promise<Registration> => {
      let event = stateRef.current.events.find((e) => e.id === eventId);
      if (!event) {
        // Public visitors: the event came from the DB server-side and is not
        // in the local store — fetch its public projection by id/slug.
        try {
          const res = await api(`/api/events/${eventId}`);
          if (res.ok) {
            const data = (await res.json()) as { event: DbEvent };
            event = dbEventToEventItem(data.event);
          }
        } catch {
          /* handled below */
        }
      }
      if (!event) throw new Error("Event not found");
      const answersArr = event.fields.map((field) => {
        const raw = values[field.id];
        return {
          fieldId: field.id,
          label: field.label,
          value: Array.isArray(raw) ? raw.join(", ") : raw || "",
        };
      });
      const name =
        answersArr.find((a) => a.label.toLowerCase() === "full name")?.value ||
        "Guest participant";
      const email =
        answersArr.find(
          (a) => event.fields.find((f) => f.id === a.fieldId)?.type === "EMAIL",
        )?.value || "";
      const phone =
        answersArr.find(
          (a) => event.fields.find((f) => f.id === a.fieldId)?.type === "PHONE",
        )?.value || "";

      const localRegistration = (): Registration => ({
        id: `REG-${event.name.replace(/[^A-Z0-9]/gi, "").slice(0, 6).toUpperCase()}-${Date.now().toString().slice(-6)}`,
        eventId,
        ticketId,
        name,
        email,
        phone,
        createdAt: new Date().toISOString(),
        answers: answersArr.filter((a) => a.value),
      });

      try {
        const res = await api("/api/registrations", {
          method: "POST",
          body: JSON.stringify({
            eventId,
            ticketId,
            name,
            email,
            phone: phone || undefined,
            consent,
            answers: values,
          }),
        });
        const payload = (await res.json().catch(() => ({}))) as {
          registration?: {
            id: string;
            publicId?: string;
            eventId: string;
            ticketId: string;
            name: string;
            email: string;
            phone: string | null;
            createdAt: string;
            answers?: { fieldId: string | null; label: string; value: string }[];
          };
          error?: string;
        };
        if (!res.ok || !payload.registration) {
          if (res.status === 409)
            throw new Error(
              payload.error === "DUPLICATE_REGISTRATION"
                ? "You are already registered for this event with that email."
                : "This event is sold out.",
            );
          if (res.status === 422)
            throw new Error("Please check the highlighted answers and try again.");
          if (res.status === 429)
            throw new Error("Too many attempts — please wait a moment.");
          if (res.status >= 500) {
            if (!DEMO_MODE) {
              throw new Error("Registration is currently unavailable. Please try again in a moment.");
            }
            const local = localRegistration();
            setState((s) => ({ ...s, registrations: [local, ...s.registrations] }));
            return local;
          }
          throw new Error("Registration is currently closed.");
        }
        const registration = dbRegistrationToRegistration({
          ...payload.registration,
          createdAt: payload.registration.createdAt,
        });
        setState((s) => ({
          ...s,
          registrations: [registration, ...s.registrations],
        }));
        return registration;
      } catch (error) {
        if (error instanceof Error && !(error instanceof TypeError)) throw error;
        if (!DEMO_MODE) {
          throw new Error("Registration is currently unavailable. Please try again in a moment.");
        }
        const local = localRegistration();
        setState((s) => ({
          ...s,
          registrations: [local, ...s.registrations],
        }));
        return local;
      }
    },
    [],
  );

  const takeDownEvent = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      events: s.events.map((e) =>
        e.id === id
          ? { ...e, status: "CANCELLED" as const, registrationOpen: false }
          : e,
      ),
    }));
    if (apiModeRef.current && isDbId(id)) {
      void api(`/api/admin/events/${id}`, {
        method: "PATCH",
        body: JSON.stringify({}),
      })
        .then((res) => { if (!res.ok) notifySyncError("Event could not be taken down on the server."); })
        .catch(() => notifySyncError("Event could not be taken down on the server."));
    }
  }, []);

  const toggleOrganization = useCallback((id: string) => {
    const org = stateRef.current.organizations.find((o) => o.id === id);
    setState((s) => ({
      ...s,
      organizations: s.organizations.map((o) =>
        o.id === id ? { ...o, active: !o.active } : o,
      ),
    }));
    if (apiModeRef.current && org && isDbId(id)) {
      void api(`/api/admin/organizations/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !org.active }),
      })
        .then((res) => { if (!res.ok) notifySyncError("Organization could not be updated on the server."); })
        .catch(() => notifySyncError("Organization could not be updated on the server."));
    }
  }, []);

  const updateOrganization = useCallback(
    async (input: Partial<PlatformState["organization"]>) => {
      setState((s) => ({
        ...s,
        organization: { ...s.organization, ...input },
      }));
      if (!apiModeRef.current) return true;
      try {
        const res = await api("/api/organization", {
          method: "PATCH",
          body: JSON.stringify(input),
        });
        return res.ok;
      } catch {
        return false;
      }
    },
    [],
  );

  const value = useMemo<StoreValue>(
    () => ({
      state,
      hydrated,
      apiMode,
      login,
      logout,
      signup,
      createEvent,
      updateEvent,
      deleteEvent,
      register,
      markNotificationsRead: () =>
        setState((s) => ({
          ...s,
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),
      toggleOrganization,
      takeDownEvent,
      updateOrganization,
    }),
    [
      state,
      hydrated,
      apiMode,
      login,
      logout,
      signup,
      createEvent,
      updateEvent,
      deleteEvent,
      register,
      toggleOrganization,
      takeDownEvent,
      updateOrganization,
    ],
  );
  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}
export function usePlatform() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("usePlatform must be used inside PlatformProvider");
  return context;
}
