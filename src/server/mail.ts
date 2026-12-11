import { env } from "@/server/env";

async function sendEmail(input: { to: string[]; subject: string; text: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { delivered: false, reason: "EMAIL_NOT_CONFIGURED" } as const;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      signal: AbortSignal.timeout(5000),
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env().MAIL_FROM || "Gatherly <onboarding@resend.dev>",
        to: input.to,
        subject: input.subject,
        text: input.text,
      }),
    });
    if (!response.ok) return { delivered: false, reason: "EMAIL_FAILED" } as const;
    return { delivered: true } as const;
  } catch {
    return { delivered: false, reason: "EMAIL_FAILED" } as const;
  }
}

/** Fixed-origin outbound request: no user-controlled URL is fetched. */
export async function sendConfirmationEmail(input: {
  to: string;
  name: string;
  eventName: string;
  publicId: string;
}) {
  return sendEmail({
    to: [input.to],
    subject: `You're registered for ${input.eventName}`,
    text: `Hi ${input.name}, your registration for ${input.eventName} is confirmed. Registration ID: ${input.publicId}.`,
  });
}

export async function sendResetEmail(input: { to: string; name: string; resetUrl: string }) {
  return sendEmail({
    to: [input.to],
    subject: "Reset your Gatherly password",
    text: `Hi ${input.name}, we received a request to reset your Gatherly password. This link expires in 1 hour and can be used once:\n\n${input.resetUrl}\n\nIf this was not you, ignore this email — your password has not changed.`,
  });
}

export async function sendContactEmail(input: {
  to: string;
  fromName: string;
  fromEmail: string;
  eventName: string;
  message: string;
}) {
  return sendEmail({
    to: [input.to],
    subject: `Message about ${input.eventName} from ${input.fromName}`,
    text: `${input.message}\n\n— ${input.fromName} <${input.fromEmail}>`,
  });
}
