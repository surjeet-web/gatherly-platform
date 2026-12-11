"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button, Card, Field, Input } from "@/components/ui/primitives";
import { AuthLayout } from "./auth-screens";
import { apiUrl } from "@/lib/api-base";
import { useToast } from "@/components/ui/feedback";

export function ResetPasswordScreen() {
  const router = useRouter();
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8 || !/\d/.test(password) || !/[a-zA-Z]/.test(password)) {
      setError("Use 8+ characters with at least one letter and one number.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    const token = new URLSearchParams(window.location.search).get("token") || "";
    if (!token) {
      setError("This reset link is incomplete. Request a new one from the sign-in page.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(apiUrl("/api/auth/reset-password"), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      if (!res.ok) {
        setError("This link has expired or was already used. Request a new reset link.");
        return;
      }
      toast("Password updated — sign in with your new password");
      router.push("/login");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <span className="label">Account recovery</span>
      <h1 className="display-title mt-3 text-4xl">Set a new password</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Choose a new password for your organization workspace.
      </p>
      <form onSubmit={submit} className="mt-7">
        {error && (
          <p className="mb-4 rounded-xl bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]">
            {error}
          </p>
        )}
        <Field label="New password" hint="8+ characters with a letter and a number.">
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
        </Field>
        <div className="mt-4">
          <Field label="Confirm new password">
            <Input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
            />
          </Field>
        </div>
        <Button type="submit" size="lg" className="mt-6 w-full" loading={busy}>
          Update password <ArrowRight className="size-4" />
        </Button>
      </form>
      <Card className="mt-6 p-4 text-[11px] text-[var(--muted)]">
        Reset links expire after 1 hour and can be used once. After resetting,
        all existing sign-in sessions are revoked.
      </Card>
    </AuthLayout>
  );
}
