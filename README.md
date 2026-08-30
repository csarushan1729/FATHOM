# Fathom

**This plan fails if retrieval is wrong.**

Fathom is a structural analyzer for plans, architectures, and AI-generated designs. It is not a chatbot. A brief becomes a claim graph. Each node gets a **blast radius** (how much of the plan dies if it is wrong) and **confidence** (how well the brief actually supports it). The **keystone** is the load-bearing assumption. Stress-test it. Flip it false. Watch the cascade.

## Why not paste this into ChatGPT

A chatbot will give you a fluent list of risks, a different one tomorrow, and no way to put a load on a single sentence. Fathom gives you a graph, two numbers people mix up, and a named stone you can flip. If that is not worth more than a chat window, use the chat window.

## What “good” looks like

Prepared cases are not decorations. Each was written against a failure a competent reviewer already knows:

| Case | Known load-bearing failure | Fathom’s keystone |
|---|---|---|
| We’ll just RAG it | kNN retrieval, not the chat UI | retrieval |
| The agent that books the flight | Tool calls are not idempotent | idempotent |
| Payments are double-charging | Webhook identity / idempotency | webhook-idemp |
| A million QPS rate limiter | Fail-open on Redis loss | fail-open |
| We’ll fine-tune later | You do not have labels | labels |

If Fathom had named a veneer, the case would have been thrown out. Live custom briefs are a model’s first pass — then you stress the stone.

## Try it

- Open a prepared case. **No key.** This is the first-time path.
- Or paste a design / incident / model-written plan and **Decompose**.
- Select a claim → **Stress test** or **What if false**.
- **Share** a trace. Do not paste secrets or personal data.

## Stack

- TanStack Start, React 19, Tailwind v4
- Optional hosted `GROQ_API_KEY` so visitors can decompose without pasting a key (rate-limited)
- Bring-your-own-key otherwise (Groq free tier, OpenRouter, Gemini, OpenAI, xAI). Keys stay in the browser.
- Postgres (Neon in production, PGLite in preview) for immutable share traces
- No accounts. Traces are unowned share links.

## Run locally

```bash
npm install
npm run dev
```

Prepared cases work with no key. Custom briefs need `GROQ_API_KEY` (or a key pasted in the lab).

```bash
npm run build
npm run typecheck
```

## Deploy (Vercel)

1. Push this repo to GitHub.
2. Import the project in Vercel.
3. Set environment variables (server-only, never `VITE_` for secrets):

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | For share links | Neon (or any Postgres) connection string |
| `GROQ_API_KEY` | Optional, recommended for launch | Hosted Groq key so visitors can decompose without pasting. Free tier. Rate-limited. |
| `XAI_API_KEY` | Optional | Hosted Grok fallback (paid) |

4. Apply `migrations/0002_traces.sql` (Vercel build runs `npm run db:migrate` when `DATABASE_URL` is set).
5. Deploy. Auth stays off.

Without a hosted key, prepared cases still work; custom briefs ask for a `gsk_` Groq key in the browser.

## Product language

- Claim graph, not chat transcript
- Blast radius ≠ importance
- Confidence is epistemic, not rhetorical
- Keystone: high blast, low support, on the path to the goal
- Stress test = proof load on one beam
- What-if = flip a node and recompute what still stands

## License

Use it. Attribute it. Don’t paste other people’s secrets into it.
