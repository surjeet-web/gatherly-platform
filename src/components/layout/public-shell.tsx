import Link from "next/link";
import type { ReactNode } from "react";

export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect width="32" height="32" rx="8" fill="#111111" />
      <circle cx="10" cy="10" r="2.4" fill="#e3f58a" />
      <circle cx="16" cy="10" r="2.4" fill="#5e9c97" />
      <circle cx="22" cy="10" r="2.4" fill="#f2f1ee" />
      <circle cx="10" cy="16" r="2.4" fill="#5e9c97" />
      <circle cx="16" cy="16" r="2.4" fill="#e3f58a" />
      <circle cx="22" cy="16" r="2.4" fill="#e2a83c" />
      <circle cx="10" cy="22" r="2.4" fill="#f2f1ee" />
      <circle cx="16" cy="22" r="2.4" fill="#e2a83c" />
      <circle cx="22" cy="22" r="2.4" fill="#5e9c97" />
    </svg>
  );
}

export function PublicHeader({ right }: { right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex h-[64px] items-center gap-6 border-b border-[var(--line-soft)] bg-white/92 px-5 backdrop-blur-xl sm:px-[6vw]">
      <Link href="/dashboard" className="flex items-center gap-2">
        <BrandMark />
        <span className="text-[22px] font-extrabold tracking-[-.045em]">
          gatherly
        </span>
      </Link>
      <nav className="ml-auto hidden items-center gap-6 text-[12px] text-[var(--muted)] md:flex">
        <a href="#about" className="hover:text-[var(--foreground)]">
          About
        </a>
        <a href="#schedule" className="hover:text-[var(--foreground)]">
          Schedule
        </a>
        <a href="#venue" className="hover:text-[var(--foreground)]">
          Venue
        </a>
        <a href="#faq" className="hover:text-[var(--foreground)]">
          FAQs
        </a>
      </nav>
      {right}
    </header>
  );
}

export function PublicFooter({ email }: { email: string }) {
  return (
    <footer className="grain bg-[var(--ink-900)] px-[6vw] py-10 text-[var(--ivory-100)]">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <Link href="/dashboard" className="flex items-center gap-2">
          <BrandMark size={26} />
          <span className="text-[20px] font-extrabold tracking-[-.045em]">
            gatherly
          </span>
        </Link>
        <p className="text-[11px] text-white/45">
          Made for moments that matter. © 2027 Gatherly.
        </p>
        <a
          href={`mailto:${email}`}
          className="text-[11px] text-white/60 hover:text-white"
        >
          {email}
        </a>
      </div>
    </footer>
  );
}
