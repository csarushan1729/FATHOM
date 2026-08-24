# Fathom

**Find the assumption that collapses the system.**

Fathom is a structural analyzer for plans, architectures, and AI-generated designs. It is not a chatbot. A brief becomes a claim graph. Each node gets a blast radius (how much of the plan dies if it is wrong) and an epistemic confidence (how well the brief actually supports it). The **keystone** is the load-bearing assumption. Stress-test it. Flip it false. Watch the cascade.

Chat hides structure. Structure is the job.

## Why it exists

Fluent plans — from models and from people — rest on untested load. Retrieval that “just works.” Tools that are “safe to retry.” A fine-tune that will “be the moat later.” Fathom names the sentence that, if wrong, means you did not build the thing you think you built.

## Try it

- Open a prepared case (RAG, agents, incidents, rate limiting, AI startup plans). These run instantly.
- Or paste a design / incident / model-written plan and **Decompose**.
- Select a claim → **Stress test** (adversarial load) or **What if false** (cascade).
- **Share** a trace. Do not paste secrets or personal data.

Read [the method](./src/routes/method.tsx) in the product: fluency is not structure.

## Stack

- TanStack Start, React 19, Tailwind v4
- Grok (`grok-4.5`) for live decompose / stress / what-if
- Postgres (Neon in production, PGLite in preview) for immutable share traces
- No accounts. Traces are unowned share links.

## Run locally

```bash
npm install
npm run dev
```

Live analysis needs `XAI_API_KEY` in the server environment. Prepared cases work without it.

```bash
npm run build
npm run typecheck
```

## Deploy (Vercel)

This app is built for Vercel (Nitro `vercel` preset).

1. Push this repo to GitHub.
2. Import the project in Vercel.
3. Set environment variables (server-only, never `VITE_` for secrets):

| Variable | Required | Purpose |
|---|---|---|
| `XAI_API_KEY` | For live decompose / stress / what-if | [xAI API](https://docs.x.ai) key |
| `DATABASE_URL` | For share links | Neon (or any Postgres) connection string |

4. Apply `migrations/0002_traces.sql` to that database (Vercel build runs `npm run db:migrate` when `DATABASE_URL` is set).
5. Deploy. Auth stays off.

Without `XAI_API_KEY`, the prepared cases still work; custom briefs will show that AI is unavailable. Without `DATABASE_URL`, share links will not persist in production.

## Product language (use this, not “AI wrapper”)

- Claim graph, not chat transcript
- Blast radius ≠ importance
- Confidence is epistemic, not rhetorical
- Keystone: the assumption with high blast and low support, on the path to the goal
- Stress test = proof load on one beam
- What-if = flip a node and recompute what still stands

## License

Use it. Attribute it. Don’t paste other people’s secrets into it.
