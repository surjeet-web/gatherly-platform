"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Filter,
  FormInput,
  HelpCircle,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { usePlatform } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Avatar, Badge, Button } from "@/components/ui/primitives";
import { Drawer, Modal } from "@/components/ui/overlays";
import { useToast } from "@/components/ui/feedback";

const groups = [
  {
    label: "Menu",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/events", label: "Events", icon: CalendarDays },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/playbook", label: "Feature playbook", icon: BookOpen },
    ],
  },
  {
    label: "People",
    items: [
      { href: "/participants", label: "Participants", icon: Users },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    label: "Build",
    items: [
      { href: "/events/new", label: "New event", icon: Plus },
      { href: "", label: "Landing page", icon: Layers, build: "landing" },
      { href: "", label: "Form builder", icon: FormInput, build: "form" },
      { href: "", label: "Tickets", icon: Ticket, build: "tickets" },
    ],
  },
  {
    label: "Platform",
    items: [
      { href: "/admin", label: "Admin console", icon: ShieldCheck },
      { href: "/help", label: "Help & resources", icon: HelpCircle },
      { href: "/design-atlas", label: "Design atlas", icon: Layers },
    ],
  },
] as const;

const hubNames: Record<string, string> = {
  dashboard: "Overview",
  events: "Events",
  participants: "Participants",
  analytics: "Analytics",
  settings: "Settings",
  admin: "Admin console",
  help: "Help & resources",
  playbook: "Feature playbook",
  "design-atlas": "Design atlas",
  landing: "Landing page",
  form: "Form builder",
  tickets: "Tickets",
};

function TopIcon({
  label,
  children,
  onClick,
}: {
  label: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      className="ds-icon-btn text-[#333333]"
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const { state, hydrated, logout, markNotificationsRead } = usePlatform();
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  // Fail closed: without a real (or explicit demo-mode) session there is no workspace.
  useEffect(() => {
    if (hydrated && !state.authenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, state.authenticated, pathname, router]);

  // Surface background sync failures instead of silently losing edits.
  useEffect(() => {
    const onSyncError = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      toast(detail || "A change could not be saved to the server.", "error");
    };
    window.addEventListener("gatherly:sync-error", onSyncError);
    return () => window.removeEventListener("gatherly:sync-error", onSyncError);
  }, [toast]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const firstEvent = state.events[0];
  const segments = pathname.split("/").filter(Boolean);
  const hub =
    segments[0] === "events" && segments[2]
      ? (hubNames[segments[2]] || "Events")
      : (hubNames[segments[0]] || "Overview");

  const isActive = (href: string) =>
    href === "/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  const nav = (
    <>
      {groups.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <p className="mb-1.5 mt-4 px-1.5 text-[12px] text-[var(--muted)]">
              {group.label}
            </p>
          )}
          <nav className="space-y-0.5">
            {group.items.map((item) => {
              const href =
                "build" in item && item.build && firstEvent
                  ? `/events/${firstEvent.id}/${item.build}`
                  : item.href;
              if (!href) return null;
              const active = isActive(href);
              return (
                <Link
                  key={item.label}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "ds-nav-item",
                    active && "active",
                    collapsed && "justify-center px-0",
                  )}
                >
                  <span className="ds-nav-ico">
                    <item.icon className="size-[11px]" />
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      ))}
    </>
  );

  const sidebarBody = (
    <>
      <div
        className={cn(
          "flex items-center pb-3 pt-2",
          collapsed ? "justify-center" : "justify-between px-1.5",
        )}
      >
        {!collapsed && (
          <h2 className="text-[22px] font-normal tracking-[-.3px]">Menu</h2>
        )}
        <button
          className="ds-icon-btn hidden lg:grid"
          title={collapsed ? "Expand" : "Collapse"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setCollapsed((value) => !value)}
        >
          {collapsed ? (
            <ChevronRight className="size-3.5" />
          ) : (
            <ChevronLeft className="size-3.5" />
          )}
        </button>
      </div>

      <button
        className={cn(
          "mb-4 flex w-full items-center gap-2.5 rounded-2xl bg-[#fafaf8] p-2.5 text-left transition hover:bg-white",
          collapsed && "justify-center px-0",
        )}
        onClick={() => toast(`You are in the ${state.organization.name} workspace`)}
        title={state.organization.name}
      >
        <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-gradient-to-br from-pink-400 via-orange-400 to-red-400 text-[11px] font-bold text-white">
          {state.organization.name.slice(0, 1)}
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-[12px] font-medium leading-tight">
                {state.organization.name}
              </b>
              <span className="block text-[10px] text-[var(--muted)]">
                Organization workspace
              </span>
            </span>
            <ChevronRight className="size-3 text-[var(--muted)]" />
          </>
        )}
      </button>

      {!collapsed && (
        <button
          onClick={() => setSearchOpen(true)}
          className="mb-2 flex w-full items-center gap-2 rounded-full border border-[#d8d8d3] bg-[rgba(255,255,255,.55)] px-3 py-2 text-left text-[11.5px] text-[var(--muted)] transition hover:bg-white"
        >
          <Search className="size-3.5" />
          <span className="flex-1">Search...</span>
          <span className="rounded bg-[#ececec] px-1.5 py-0.5 font-mono text-[9px]">
            ⌘K
          </span>
        </button>
      )}

      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto pb-1">{nav}</div>

      {!collapsed && (
        <div className="mt-3 rounded-2xl bg-[#fafaf8] p-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium">Launch checklist</p>
            <span className="font-mono text-[9px] text-[var(--muted)]">3 / 5</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#ececec]">
            <span className="block h-full w-3/5 rounded-full bg-[var(--teal)]" />
          </div>
          <p className="mt-1.5 text-[10px] leading-relaxed text-[var(--muted)]">
            Publish your page and invite your first participants.
          </p>
        </div>
      )}

      <div
        className={cn(
          "mt-3 flex items-center gap-2 border-t border-[#e2e2de] pt-3",
          collapsed && "justify-center",
        )}
      >
        <Avatar name={state.user.name} size="sm" className="size-[30px]" />
        {!collapsed && (
          <>
            <div className="min-w-0 flex-1">
              <b className="block truncate text-[11.5px] font-medium">
                {state.user.name}
              </b>
              <span className="block truncate text-[10px] text-[var(--muted)]">
                Lead organizer
              </span>
            </div>
            <button
              onClick={logout}
              aria-label="Log out"
              title="Log out"
              className="ds-icon-btn text-[var(--muted)]"
            >
              <LogOut className="size-3.5" />
            </button>
          </>
        )}
      </div>
    </>
  );

  return (
    <div className="h-dvh bg-[#ececec]">
      <div className="flex h-full flex-col overflow-hidden bg-[#ececec]">
        {/* ── Top bar ── */}
        <header className="flex h-[60px] shrink-0 items-center justify-between gap-3 px-4 sm:px-[22px]">
          <div className="flex min-w-0 items-center gap-3 text-[14px]">
            <button
              className="ds-icon-btn lg:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-4" />
            </button>
            <span className="grid-icon" aria-hidden />
            <strong className="truncate font-medium">Gatherly</strong>
            <span className="hidden h-[18px] w-px bg-[#c9c9c5] sm:block" />
            <span className="hidden truncate text-[var(--muted)] sm:block">
              {hub} Hub
            </span>
          </div>
          <div className="flex items-center gap-2">
            <TopIcon label="Search" onClick={() => setSearchOpen(true)}>
              <Search className="size-4" />
            </TopIcon>
            <span className="hidden sm:contents">
              <TopIcon
                label="Tasks"
                onClick={() => router.push("/dashboard")}
              >
                <Check className="size-4" />
              </TopIcon>
              <TopIcon label="New event" onClick={() => router.push("/events/new")}>
                <Plus className="size-4" />
              </TopIcon>
              <TopIcon
                label="Ideas"
                onClick={() => toast("You are building something people will remember")}
              >
                <Sparkles className="size-4" />
              </TopIcon>
              <TopIcon label="Filter" onClick={() => router.push("/events")}>
                <Filter className="size-4" />
              </TopIcon>
              <TopIcon label="Settings" onClick={() => router.push("/settings")}>
                <Settings className="size-4" />
              </TopIcon>
              <TopIcon label="Help" onClick={() => router.push("/help")}>
                <HelpCircle className="size-4" />
              </TopIcon>
              <button
                className="ds-icon-btn relative text-[#333333]"
                aria-label="Notifications"
                title="Notifications"
                onClick={() => {
                  setNotificationsOpen(true);
                  markNotificationsRead();
                }}
              >
                <Bell className="size-4" />
                {state.notifications.some((n) => !n.read) && (
                  <span className="absolute right-1 top-1 size-[7px] rounded-full bg-[#e2563f] ring-2 ring-[#ececec]" />
                )}
              </button>
            </span>
            <span className="ml-1 hidden h-[22px] w-px bg-[#d8d8d3] sm:block" />
            <Link href="/settings" title="Organization settings" aria-label="Organization settings">
              <Avatar name={state.user.name} size="sm" className="size-[30px]" />
            </Link>
          </div>
        </header>

        {/* ── Layout ── */}
        <div
          className={cn(
            "grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)]",
            collapsed
              ? "lg:grid-cols-[68px_minmax(0,1fr)]"
              : "lg:grid-cols-[200px_minmax(0,1fr)]",
          )}
        >
          <aside
            className={cn(
              "hidden min-h-0 flex-col overflow-hidden px-3 pb-3 lg:flex",
              collapsed ? "px-2" : "pl-3.5 pr-2.5",
            )}
          >
            {sidebarBody}
          </aside>

          <main className="scroll-thin min-h-0 overflow-y-auto px-3 pb-4 sm:px-4">
            {children}
          </main>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="scroll-thin absolute inset-y-0 left-0 flex w-[260px] flex-col overflow-y-auto bg-[#ececec] p-3.5 shadow-2xl">
            <button
              className="ds-icon-btn mb-2 self-end"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            >
              <X className="size-4" />
            </button>
            {sidebarBody}
          </aside>
        </div>
      )}

      <Drawer
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        title="Notifications"
      >
        <div className="space-y-2">
          {state.notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                "rounded-2xl p-4",
                n.read
                  ? "border border-[#e2e2de] bg-[#fafaf8]"
                  : "bg-[var(--lime-soft)]",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <b className="text-xs font-medium">{n.title}</b>
                {!n.read && <Badge tone="green">New</Badge>}
              </div>
              <p className="mt-1 text-[11px] text-[var(--muted)]">{n.body}</p>
              <p className="mt-2 text-[10px] text-[var(--muted)]">{n.time}</p>
            </div>
          ))}
        </div>
        <Button
          className="mt-5 w-full"
          variant="dark"
          onClick={() => {
            markNotificationsRead();
            setNotificationsOpen(false);
            toast("You're all caught up");
          }}
        >
          Mark all as read
        </Button>
      </Drawer>

      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search your workspace"
        description="Find an event or jump to a participant."
      >
        <div className="ds-search">
          <Search className="size-4 text-[var(--muted)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm outline-none"
            placeholder="Try “FutureForward” or “Maya”"
          />
        </div>
        <div className="mt-4 space-y-2">
          {state.events
            .filter((e) => e.name.toLowerCase().includes(query.toLowerCase()))
            .map((e) => (
              <button
                key={e.id}
                onClick={() => {
                  setSearchOpen(false);
                  router.push(`/events/${e.id}`);
                }}
                className="flex w-full items-center gap-3 rounded-2xl bg-[#fafaf8] p-3 text-left transition hover:bg-[var(--lime-soft)]"
              >
                <CalendarDays className="size-4 text-[var(--teal-dark)]" />
                <span className="flex-1 text-xs font-medium">{e.name}</span>
                <Badge tone={e.status === "PUBLISHED" ? "green" : "amber"}>
                  {e.status}
                </Badge>
              </button>
            ))}
          {query &&
            state.registrations
              .filter((r) => r.name.toLowerCase().includes(query.toLowerCase()))
              .map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    setSearchOpen(false);
                    router.push("/participants");
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl bg-[#fafaf8] p-3 text-left transition hover:bg-[var(--lime-soft)]"
                >
                  <Users className="size-4 text-[var(--teal-dark)]" />
                  <span className="flex-1 text-xs font-medium">{r.name}</span>
                  <span className="text-[10px] text-[var(--muted)]">{r.email}</span>
                </button>
              ))}
          {!query && (
            <p className="flex items-center gap-2 px-1 pt-1 text-[11px] text-[var(--muted)]">
              <FileText className="size-3.5" /> Start typing to search events
              and participants.
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
