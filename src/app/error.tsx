"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui/primitives";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) { useEffect(() => { console.error(error); }, [error]); return <main className="grid min-h-screen place-items-center p-6"><div className="max-w-md text-center"><span className="font-mono text-xs text-[var(--danger)]">SOMETHING WENT SIDEWAYS</span><h1 className="display-title mt-4 text-5xl">A small pause.</h1><p className="mt-3 text-sm text-[var(--muted)]">Your information is safe. Try again, or return to your workspace.</p><Button className="mt-6" onClick={reset}>Try again</Button></div></main>; }
