import { z } from "zod";

const WebEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_API_BASE_URL: z
    .string()
    .url()
    .refine((val) => val.endsWith("/api/v1"), {
      message: "NEXT_PUBLIC_API_BASE_URL должен заканчиваться префиксом /api/v1",
    })
    .default("http://localhost:3000/api/v1"),
  BACKEND_INTERNAL_API_URL: z
    .string()
    .url()
    .refine((val) => val.endsWith("/api/v1"), {
      message: "BACKEND_INTERNAL_API_URL должен заканчиваться префиксом /api/v1",
    })
    .default("http://localhost:8000/api/v1"),
  NEXT_PUBLIC_ENABLE_DEMO_API: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  NEXT_PUBLIC_DEFAULT_COUNTRY: z.literal("KG").default("KG"),
  NEXT_PUBLIC_DEFAULT_CURRENCY: z.literal("KGS").default("KGS"),
  NEXT_PUBLIC_DEFAULT_TIMEZONE: z.string().min(3).default("Asia/Bishkek"),
});

const MobileEnvSchema = z.object({
  EXPO_PUBLIC_API_BASE_URL: z
    .string()
    .url()
    .refine((val) => val.endsWith("/api/v1"), {
      message: "EXPO_PUBLIC_API_BASE_URL должен заканчиваться префиксом /api/v1",
    })
    .default("http://localhost:8000/api/v1"),
  EXPO_PUBLIC_DEFAULT_CURRENCY: z.literal("KGS").default("KGS"),
  EXPO_PUBLIC_DEFAULT_TIMEZONE: z.string().min(3).default("Asia/Bishkek"),
});

export type WebEnv = z.infer<typeof WebEnvSchema>;
export type MobileEnv = z.infer<typeof MobileEnvSchema>;

export const STANDARD_NETWORK_PORTS = {
  REVERSE_PROXY_HTTP: 80,
  REVERSE_PROXY_HTTPS: 443,
  WEB_NEXTJS: 3000,
  BACKEND_API_GATEWAY: 8000,
  MOBILE_EXPO_METRO: 8081,
} as const;

export function parseWebEnv(rawEnv: Record<string, string | undefined>): WebEnv {
  const parsed = WebEnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Ошибка конфигурации окружения Web (.env): ${details}`);
  }
  return parsed.data;
}

export function parseMobileEnv(rawEnv: Record<string, string | undefined>): MobileEnv {
  const parsed = MobileEnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Ошибка конфигурации окружения Mobile (.env): ${details}`);
  }
  return parsed.data;
}
