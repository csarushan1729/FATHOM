export const PROVIDER_IDS = ["groq", "openrouter", "google", "openai", "xai"] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export interface Provider {
  id: ProviderId;
  label: string;
  blurb: string;
  docs: string;
  docsLabel: string;
  baseUrl: string;
  model: string;
  free: boolean;
}

export const PROVIDERS: Record<ProviderId, Provider> = {
  groq: {
    id: "groq",
    label: "Groq",
    blurb: "Free tier, no card. Fast. Use this if you have no budget.",
    docs: "https://console.groq.com/keys",
    docsLabel: "console.groq.com/keys",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "llama-3.3-70b-versatile",
    free: true,
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    blurb: "One key, many models. Some routes are free.",
    docs: "https://openrouter.ai/keys",
    docsLabel: "openrouter.ai/keys",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "meta-llama/llama-3.3-70b-instruct:free",
    free: true,
  },
  google: {
    id: "google",
    label: "Google AI",
    blurb: "Gemini free tier from AI Studio.",
    docs: "https://aistudio.google.com/apikey",
    docsLabel: "aistudio.google.com/apikey",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "gemini-2.0-flash",
    free: true,
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    blurb: "Paid. Use if you already have a key.",
    docs: "https://platform.openai.com/api-keys",
    docsLabel: "platform.openai.com/api-keys",
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    free: false,
  },
  xai: {
    id: "xai",
    label: "xAI",
    blurb: "Grok. Paid credits.",
    docs: "https://console.x.ai",
    docsLabel: "console.x.ai",
    baseUrl: "https://api.x.ai/v1",
    model: "grok-4.5",
    free: false,
  },
};

export const DEFAULT_PROVIDER: ProviderId = "groq";

export interface LlmCreds {
  provider: ProviderId;
  apiKey: string;
}

export function isProviderId(v: unknown): v is ProviderId {
  return typeof v === "string" && (PROVIDER_IDS as readonly string[]).includes(v);
}

export function sanitizeKey(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, 256);
}

export const STORAGE_KEY = "fathom.llm";
