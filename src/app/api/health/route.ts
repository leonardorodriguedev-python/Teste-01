import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { getBusinessConfig, getEnv } from "@/lib/config";

export const dynamic = "force-dynamic";

export function GET() {
  const env = getEnv();
  const business = getBusinessConfig();
  db().prepare("SELECT 1").get();

  return NextResponse.json({
    status: "ok",
    companyConfigured: business.companyName.length > 0,
    browserConfigured: Boolean(env.CHROME_CDP_URL && env.CHROME_PROFILE_DIR),
    openAiConfigured: Boolean(env.OPENAI_API_KEY && env.OPENAI_MODEL && env.OPENAI_MODEL_FAST),
    metaConfigured: Boolean(
      env.INSTAGRAM_APP_SECRET &&
        env.INSTAGRAM_PAGE_ACCESS_TOKEN &&
        env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN &&
        env.INSTAGRAM_BUSINESS_ACCOUNT_ID,
    ),
  });
}
