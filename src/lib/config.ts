import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";

const businessSchema = z.object({
  ownerName: z.string().min(1), ownerRole: z.string().min(1), companyName: z.string().min(1),
  companyWebsite: z.string().url(), instagramHandle: z.string().regex(/^@/), whatsappLink: z.string().url(),
  oneLinePitch: z.string().min(1), howItWorks: z.array(z.string()).min(1),
  verifiedClaims: z.array(z.string()), unverifiedClaims: z.array(z.string()),
  icpSegments: z.array(z.string()), icpKeywords: z.array(z.string()), subscriptionCta: z.string(),
  geography: z.string(), affiliateTopics: z.array(z.string()), affiliateGroupLink: z.string().url().nullable()
});

export type BusinessConfig = z.infer<typeof businessSchema>;
let cached: BusinessConfig | undefined;
export function getBusinessConfig(): BusinessConfig {
  cached ??= businessSchema.parse(JSON.parse(readFileSync(resolve("config/business.json"), "utf8")));
  return cached;
}

const envSchema = z.object({
  DATABASE_URL: z.string().default("data/app.db"), OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().optional(), OPENAI_MODEL_FAST: z.string().optional(),
  OPENAI_MONTHLY_BUDGET_USD: z.coerce.number().nonnegative().default(10),
  CHROME_CDP_URL: z.string().url().default("http://127.0.0.1:9222"),
  CHROME_PROFILE_DIR: z.string().default(".chrome-profile"), INSTAGRAM_APP_SECRET: z.string().optional(),
  INSTAGRAM_PAGE_ACCESS_TOKEN: z.string().optional(), INSTAGRAM_WEBHOOK_VERIFY_TOKEN: z.string().optional(),
  INSTAGRAM_BUSINESS_ACCOUNT_ID: z.string().optional(), MAX_DMS_PER_DAY: z.coerce.number().int().positive().default(30),
  MIN_SECONDS_BETWEEN_DMS: z.coerce.number().int().positive().default(90), MAX_SECONDS_BETWEEN_DMS: z.coerce.number().int().positive().default(240),
  OPERATING_HOURS: z.string().regex(/^\d\d:\d\d-\d\d:\d\d$/).default("09:00-20:00"),
  OPERATING_TIMEZONE: z.string().default("America/Sao_Paulo")
}).refine(v => v.MIN_SECONDS_BETWEEN_DMS <= v.MAX_SECONDS_BETWEEN_DMS, "Invalid DM interval");
export function getEnv() { return envSchema.parse(process.env); }
