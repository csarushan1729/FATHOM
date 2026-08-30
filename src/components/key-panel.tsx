import { DEFAULT_PROVIDER, PROVIDERS, PROVIDER_IDS, type LlmCreds, type ProviderId } from "@/lib/fathom/providers";
import { Input } from "@/components/ui/input";

export function KeyPanel({
  creds,
  onChange,
  hosted,
}: {
  creds: LlmCreds;
  onChange: (next: LlmCreds) => void;
  hosted: boolean;
}) {
  const provider = PROVIDERS[creds.provider] ?? PROVIDERS[DEFAULT_PROVIDER];

  return (
    <div className="space-y-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">Your model</p>
      <p className="text-xs leading-relaxed text-muted">
        Prepared cases need no key. Custom decompose, stress test, and what-if use a key in this browser — never saved on the server.
        {hosted
          ? " A hosted key is on. You can leave this blank and still decompose."
          : " Groq is free and does not need a card. Keys start with gsk_."}
      </p>
      <label className="block">
        <span className="sr-only">Provider</span>
        <select
          className="flex h-11 w-full rounded-sm bg-raised px-3 text-sm text-fg shadow-[var(--shadow-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          value={creds.provider}
          onChange={(e) => {
            const id = e.target.value as ProviderId;
            onChange({ ...creds, provider: id });
          }}
        >
          {PROVIDER_IDS.map((id) => (
            <option key={id} value={id}>
              {PROVIDERS[id].label}
              {PROVIDERS[id].free ? " — free tier" : " — paid"}
            </option>
          ))}
        </select>
      </label>
      <Input
        type="password"
        autoComplete="off"
        spellCheck={false}
        placeholder={creds.provider === "groq" ? "gsk_…  (Groq, not Grok)" : `${provider.label} API key`}
        value={creds.apiKey}
        onChange={(e) => onChange({ ...creds, apiKey: e.target.value })}
      />
      <p className="text-xs text-faint">
        {provider.blurb}{" "}
        <a
          href={provider.docs}
          target="_blank"
          rel="noreferrer"
          className="text-muted underline-offset-4 hover:text-fg hover:underline"
        >
          {provider.docsLabel}
        </a>
      </p>
    </div>
  );
}
