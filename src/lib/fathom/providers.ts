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
  models?: string[];
  free: boolean;
}

export const PROVIDERS: Record<ProviderId, Provider> = {
  groq: {
    id: "groq",
    label: "Groq",
    blurb: "Free tier, no card. Keys start with gsk_ — not an xAI/Grok key.",
    docs: "https://console.groq.com/keys",
    docsLabel: "console.groq.com/keys",
    baseUrl: "https://api.groq.com/openai/v1",
    model: "openai/gpt-oss-20b",
    models: ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.6-27b"],
    free: true,
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    blurb: "One key, many models. Some routes are free. Keys start with sk-or-.",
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
    models: ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-flash-latest"],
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
    label: "xAI (Grok)",
    blurb: "Paid Grok credits. Keys start with xai-. This is not Groq.",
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

export function keyMismatch(provider: ProviderId, apiKey: string): string | null {
  const k = apiKey.trim();
  if (!k) return null;
  if (provider === "groq" && !k.startsWith("gsk_")) {
    if (k.startsWith("xai-")) {
      return "That is an xAI/Grok key, not Groq. Groq keys start with gsk_. Get one at console.groq.com/keys (free), or switch the dropdown to xAI (Grok) if you have credits.";
    }
    return "Groq keys start with gsk_. This one does not. Create a key at console.groq.com/keys.";
  }
  if (provider === "xai" && k.startsWith("gsk_")) {
    return "That is a Groq key. Switch the dropdown to Groq.";
  }
  if (provider === "openrouter" && k.startsWith("gsk_")) {
    return "That is a Groq key. Switch the dropdown to Groq.";
  }
  return null;
}

export const STORAGE_KEY = "fathom.llm";
