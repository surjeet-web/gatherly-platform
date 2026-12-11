"use client";
import { useState } from "react";
import { Building2, CreditCard, ShieldCheck, Upload } from "lucide-react";
import { usePlatform } from "@/lib/store";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Switch,
  Textarea,
} from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/navigation";
import { useToast } from "@/components/ui/feedback";

export function SettingsScreen() {
  const { state, updateOrganization } = usePlatform();
  const toast = useToast();
  const [name, setName] = useState(state.organization.name);
  const [email, setEmail] = useState(state.organization.email);
  const [phone, setPhone] = useState(state.organization.phone);
  const [description, setDescription] = useState(state.organization.description);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await updateOrganization({ name, email, phone, description });
    setSaving(false);
    if (ok) toast("Organization profile updated");
    else toast("Couldn’t save — that email may already be in use", "error");
  }


  function onLogo(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const logo = String(reader.result || "");
      void updateOrganization({ logo }).then((ok) =>
        toast(ok ? "Logo updated" : "Logo too large to save", ok ? "success" : "error"),
      );
    };
    reader.readAsDataURL(file);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Workspace"
        title="Organization settings"
        description="Keep your workspace details and preferences up to date. Changes save to the database."
      />
      <div className="grid items-start gap-4 xl:grid-cols-[1.3fr_.7fr]">
        <div className="space-y-4">
          <Card className="p-6">
            <CardHeader
              title="Organization profile"
              action={
                <Badge tone="green">
                  <ShieldCheck className="size-3" />
                  Verified
                </Badge>
              }
            />
            <div className="mb-6 flex items-center gap-4">
              {state.organization.logo?.startsWith("data:") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={state.organization.logo}
                  alt="Organization logo"
                  className="size-20 rounded-full object-cover"
                />
              ) : (
                <Avatar name={name} size="xl" />
              )}
              <div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] bg-white/60 px-4 py-2 text-[12px] font-medium transition hover:bg-white">
                  <Upload className="size-3.5" />
                  Upload logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => onLogo(e.target.files?.[0])}
                  />
                </label>
                <p className="mt-2 text-[10px] text-[var(--muted)]">
                  PNG or JPG, at least 400 × 400 px. Saved to your organization.
                </p>
              </div>
            </div>
            <form onSubmit={(e) => void save(e)}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Organization name" className="sm:col-span-2">
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </Field>
                <Field label="Email">
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </Field>
                <Field label="Phone">
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                </Field>
                <Field label="Description" className="sm:col-span-2">
                  <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
                </Field>
              </div>
              <Button type="submit" className="mt-5" loading={saving}>
                Save changes
              </Button>
            </form>
          </Card>

        </div>

        <div className="space-y-4">
          <div className="ink-surface grain p-6">
            <Building2 className="size-5 text-[var(--lime)]" />
            <h2 className="mt-4 text-[22px] font-normal">Free plan</h2>
            <p className="mt-1 text-[12px] text-white/45">
              Everything you need to host remarkable events.
            </p>
            <p className="my-5 text-[40px] font-light leading-none">
              $0 <span className="text-[12px] text-white/45">forever</span>
            </p>
            <p className="text-[11px] leading-relaxed text-white/55">
              Gatherly is free for thoughtful organizers — no billing portal, no card required.
            </p>
            <Button
              variant="lime"
              className="mt-5 w-full"
              onClick={() => { window.location.href = "mailto:hello@gatherly.app?subject=Gatherly%20support"; }}
              icon={<CreditCard className="size-4" />}
            >
              Contact support
            </Button>
          </div>

          <Card className="border-[#f3bfb3] p-6">
            <h2 className="text-[18px] font-normal text-[var(--danger)]">Close account</h2>
            <p className="mt-2 text-[11.5px] leading-relaxed text-[var(--muted)]">
              Permanently delete your organization and all associated data.
            </p>
            <Button
              variant="danger"
              size="sm"
              className="mt-4"
              onClick={() => toast("Email hello@gatherly.app from your organization email to request closure.", "error")}
            >
              Request closure
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
