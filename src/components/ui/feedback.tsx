"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { Button } from "./primitives";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";
interface Toast { id: number; message: string; tone: ToastTone; }
const ToastContext = createContext<(message: string, tone?: ToastTone) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toast = useCallback((message: string, tone: ToastTone = "success") => { const id = Date.now() + Math.random(); setToasts(t => [...t, { id, message, tone }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4200); }, []);
  return <ToastContext.Provider value={toast}>{children}<div className="fixed bottom-5 right-5 z-[200] flex w-[min(380px,calc(100vw-40px))] flex-col gap-2" aria-live="polite">{toasts.map(t => { const Icon = t.tone === "success" ? CheckCircle2 : t.tone === "error" ? XCircle : Info; return <div key={t.id} className={cn("flex items-center gap-3 rounded-xl bg-[var(--ink-900)] px-4 py-3 text-sm text-[var(--ivory-50)] shadow-[var(--shadow-lift)]", t.tone === "error" && "border border-[#ff9d9d40]")}><Icon className={cn("size-4 shrink-0", t.tone === "success" ? "text-[var(--sage-300)]" : t.tone === "error" ? "text-[#ff9d9d]" : "text-[var(--amethyst-300)]")} /><span className="flex-1">{t.message}</span><button onClick={() => setToasts(x => x.filter(y => y.id !== t.id))} aria-label="Dismiss notification"><X className="size-4 text-white/50" /></button></div>; })}</div></ToastContext.Provider>;
}
export function useToast() { return useContext(ToastContext); }
export function Alert({ tone = "info", title, children, action }: { tone?: "info" | "warning" | "error" | "success"; title?: string; children: ReactNode; action?: ReactNode }) { const Icon = tone === "error" ? XCircle : tone === "warning" ? AlertTriangle : tone === "success" ? CheckCircle2 : Info; const tones = { info: "bg-[var(--accent-soft)] text-[var(--accent)]", warning: "bg-[var(--warning-soft)] text-[var(--warning)]", error: "bg-[var(--danger-soft)] text-[var(--danger)]", success: "bg-[var(--success-soft)] text-[var(--success)]" }; return <div className={cn("flex items-start gap-3 rounded-xl p-4 text-xs", tones[tone])} role="alert"><Icon className="mt-0.5 size-4 shrink-0" /><div className="flex-1">{title && <b className="mb-1 block text-sm">{title}</b>}{children}</div>{action}</div>; }
export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) { return <div className="flex flex-col items-center px-6 py-16 text-center"><div className="mb-5 grid size-16 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">{icon}</div><h3 className="font-display text-2xl tracking-tight">{title}</h3><p className="mt-2 max-w-sm text-xs leading-relaxed text-[var(--muted)]">{description}</p>{action && <div className="mt-5">{action}</div>}</div>; }
export function Skeleton({ className }: { className?: string }) { return <div className={cn("skeleton", className)} aria-hidden="true" />; }
export function PageSkeleton() { return <div className="space-y-6"><Skeleton className="h-9 w-64" /><Skeleton className="h-4 w-96 max-w-full" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div><Skeleton className="h-80 rounded-2xl" /></div>; }
