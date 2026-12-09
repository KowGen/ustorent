import { parseWebEnv } from "@ustorent/shared";

const vercelFallbackUrl =
  process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;

export const webEnv = parseWebEnv({
  NEXT_PUBLIC_APP_URL:
    process.env.NEXT_PUBLIC_APP_URL ??
    (vercelFallbackUrl ? `https://${vercelFallbackUrl}` : undefined),
  NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  BACKEND_INTERNAL_API_URL: process.env.BACKEND_INTERNAL_API_URL,
  NEXT_PUBLIC_ENABLE_DEMO_API: process.env.NEXT_PUBLIC_ENABLE_DEMO_API,
  NEXT_PUBLIC_DEFAULT_COUNTRY: process.env.NEXT_PUBLIC_DEFAULT_COUNTRY,
  NEXT_PUBLIC_DEFAULT_CURRENCY: process.env.NEXT_PUBLIC_DEFAULT_CURRENCY,
  NEXT_PUBLIC_DEFAULT_TIMEZONE: process.env.NEXT_PUBLIC_DEFAULT_TIMEZONE,
});
