import Link from "next/link";
import { Button } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <main className="record-bg grid min-h-screen place-items-center bg-[#ececec] p-6">
      <div className="ds-card max-w-md p-8 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[.24em] text-[var(--muted)]">
          404 · Lost in the crowd
        </p>
        <h1 className="mt-3 text-[28px] font-normal tracking-[-.02em]">
          This page wandered off.
        </h1>
        <p className="mt-2 text-[12px] leading-relaxed text-[var(--muted)]">
          The link may be outdated, or the event may no longer be public.
          Let’s get you back to familiar ground.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/dashboard">
            <Button variant="dark">Back to workspace</Button>
          </Link>
          <Link href="/">
            <Button variant="secondary">Go home</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
