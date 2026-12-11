import { z } from "zod";
const optionalTrimmed = (schema: z.ZodTypeAny) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());
const envSchema = z.object({
  SITE_URL: z.string().url().default("http://localhost:3000"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must contain at least 32 characters"),
  DATABASE_URL: z.string().min(1),
  RESEND_API_KEY: optionalTrimmed(z.string()),
  MAIL_FROM: optionalTrimmed(z.string()),
  UPSTASH_REDIS_REST_URL: optionalTrimmed(z.string().url()),
  UPSTASH_REDIS_REST_TOKEN: optionalTrimmed(z.string()),
  TRUST_PROXY: z.enum(["true", "false"]).default("false"),
});
const productionSafeSchema = envSchema.superRefine((value, ctx) => {
  if (process.env.NODE_ENV === "production" && value.SITE_URL.includes("localhost")) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["SITE_URL"], message: "SITE_URL must be the public frontend origin in production (not localhost)" });
  }
});
let cached: z.infer<typeof envSchema> | null = null;
export function env() { if (!cached) { const parsed = productionSafeSchema.safeParse(process.env); if (!parsed.success) { const details = parsed.error.issues.map(issue => `${issue.path.join(".")}: ${issue.message}`).join("; "); throw new Error(`Invalid environment configuration: ${details}`); } cached = parsed.data; } return cached; }
