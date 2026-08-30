import { createServerFn } from "@tanstack/react-start";
import { recompute } from "./metrics";
import { isProviderId, keyMismatch, PROVIDERS, sanitizeKey, type ProviderId } from "./providers";
import type { Analysis, ClaimEdge, ClaimNode, NodeKind, NodeStatus, StressResult, WhatIfResult } from "./types";

const KINDS: NodeKind[] = ["goal", "assumption", "constraint", "dependency", "risk"];
const RELS = ["requires", "supports", "threatens"] as const;

type DecomposeOk = { ok: true; analysis: Analysis };
type StressOk = { ok: true; result: StressResult };
type WhatIfOk = { ok: true; result: WhatIfResult };
type Fail = { ok: false; error: string };

export type LlmInput = { provider?: string; apiKey?: string };

const WINDOW_MS = 10 * 60 * 1000;
const MAX_CALLS = 40;
let windowStart = Date.now();
let callCount = 0;

function rateLimit(): string | null {
  const now = Date.now();
  if (now - windowStart > WINDOW_MS) {
    windowStart = now;
    callCount = 0;
  }
  if (callCount >= MAX_CALLS) {
    return "Fathom is at capacity for live analysis. Open a prepared case, or try again in a few minutes.";
  }
  callCount += 1;
  return null;
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function asNum(v: unknown, fallback = 0.5): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(1, Math.max(0, n));
}

function asStrArr(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string").slice(0, 6);
}

function parseAnalysis(raw: unknown): Analysis {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const nodesIn = Array.isArray(obj.nodes) ? obj.nodes : [];
  const edgesIn = Array.isArray(obj.edges) ? obj.edges : [];

  const nodes: ClaimNode[] = nodesIn.slice(0, 16).map((n, i) => {
    const row = (n && typeof n === "object" ? n : {}) as Record<string, unknown>;
    const kind = KINDS.includes(row.kind as NodeKind) ? (row.kind as NodeKind) : "assumption";
    const status: NodeStatus = "untested";
    return {
      id: asString(row.id, `n${i + 1}`).slice(0, 40),
      title: asString(row.title, "Untitled").slice(0, 72),
      claim: asString(row.claim).slice(0, 480),
      kind,
      confidence: asNum(row.confidence, 0.45),
      blastRadius: 0,
      loadBearing: false,
      status,
      evidence: asStrArr(row.evidence),
      counters: asStrArr(row.counters),
      failureMode: asString(row.failureMode).slice(0, 280),
    };
  });

  const ids = new Set(nodes.map((n) => n.id));
  const edges: ClaimEdge[] = edgesIn
    .slice(0, 24)
    .map((e, i) => {
      const row = (e && typeof e === "object" ? e : {}) as Record<string, unknown>;
      return {
        id: asString(row.id, `e${i + 1}`).slice(0, 40),
        from: asString(row.from),
        to: asString(row.to),
        relation: RELS.includes(row.relation as (typeof RELS)[number])
          ? (row.relation as ClaimEdge["relation"])
          : "requires",
      };
    })
    .filter((e) => ids.has(e.from) && ids.has(e.to) && e.from !== e.to);

  if (nodes.length < 3) {
    throw new Error("The model returned too thin a structure. Try a more specific brief.");
  }

  let keystoneId = asString(obj.keystoneId);
  if (!ids.has(keystoneId)) {
    keystoneId = nodes.find((n) => n.kind === "assumption")?.id ?? nodes[0].id;
  }

  return recompute({
    title: asString(obj.title, "Untitled analysis").slice(0, 80),
    domain: asString(obj.domain, "General").slice(0, 40),
    summary: asString(obj.summary).slice(0, 600),
    verdict: asString(obj.verdict).slice(0, 320),
    keystoneId,
    nodes,
    edges,
    structuralRisk: 0,
  });
}

function resolveEndpoint(input: LlmInput): {
  apiKey: string;
  baseUrl: string;
  model: string;
  models: string[];
  label: string;
  provider: ProviderId;
} {
  const userKey = sanitizeKey(input.apiKey);
  if (userKey) {
    const id: ProviderId = isProviderId(input.provider) ? input.provider : "groq";
    const mismatch = keyMismatch(id, userKey);
    if (mismatch) throw new Error(mismatch);
    const p = PROVIDERS[id];
    const models = p.models?.length ? p.models : [p.model];
    return { apiKey: userKey, baseUrl: p.baseUrl, model: models[0], models, label: p.label, provider: id };
  }
  const groqHosted = process.env.GROQ_API_KEY?.trim();
  if (groqHosted) {
    const p = PROVIDERS.groq;
    const models = p.models?.length ? p.models : [p.model];
    return {
      apiKey: groqHosted,
      baseUrl: p.baseUrl,
      model: models[0],
      models,
      label: p.label,
      provider: "groq",
    };
  }
  const hosted = process.env.XAI_API_KEY?.trim();
  if (hosted) {
    return {
      apiKey: hosted,
      baseUrl: PROVIDERS.xai.baseUrl,
      model: PROVIDERS.xai.model,
      models: [PROVIDERS.xai.model],
      label: PROVIDERS.xai.label,
      provider: "xai",
    };
  }
  throw new Error(
    "No model key. Open a prepared case (no key needed), or paste a free Groq key (starts with gsk_) under Your model.",
  );
}

async function errorDetail(res: Response): Promise<string> {
  try {
    const raw = await res.text();
    const json = JSON.parse(raw) as { error?: { message?: string }; message?: string };
    const msg = json.error?.message ?? json.message ?? raw;
    if (typeof msg === "string" && msg.trim()) return msg.replace(/\s+/g, " ").slice(0, 220);
  } catch {
    /* ignore */
  }
  return "";
}

async function completeJson(system: string, user: string, maxTokens: number, input: LlmInput): Promise<unknown> {
  const { apiKey, baseUrl, models, label } = resolveEndpoint(input);

  const limited = rateLimit();
  if (limited) throw new Error(limited);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${apiKey}`,
  };
  if (baseUrl.includes("openrouter.ai")) {
    headers["X-Title"] = "Fathom";
  }

  const prompt = `${system}\n\nRespond with a JSON object only.`;
  let lastStatus = 0;
  let lastDetail = "";

  for (const model of models) {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: maxTokens,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: prompt },
          { role: "user", content: user },
        ],
      }),
    });

    lastStatus = res.status;
    if (res.status === 401 || res.status === 403) {
      throw new Error(`That ${label} key was rejected. Groq keys start with gsk_ and come from console.groq.com/keys — not from xAI/Grok.`);
    }
    if (res.status === 429) {
      throw new Error(`${label} rate-limited this key. Wait a minute, or open a prepared case.`);
    }
    if (res.status === 404) {
      lastDetail = await errorDetail(res);
      continue;
    }
    if (!res.ok) {
      const detail = await errorDetail(res);
      throw new Error(detail ? `${label}: ${detail}` : `${label} returned ${res.status}. Open a prepared case, or try Groq with a gsk_ key.`);
    }

    const body = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = body.choices?.[0]?.message?.content ?? "";
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("The model did not return a structure.");
    return JSON.parse(text.slice(start, end + 1));
  }

  throw new Error(
    lastDetail
      ? `${label}: ${lastDetail}`
      : `${label} returned ${lastStatus}. Use a Groq key (gsk_), not a Grok/xAI key.`,
  );
}

const DECOMPOSE_SYS = `You are a staff engineer performing structural analysis of a plan, architecture, or incident.
Extract the claim graph. Do not invent a better plan. Do not coach. Find what the argument is already resting on.

Return JSON:
{
  "title": string,
  "domain": string,
  "summary": string (2-3 sentences, cold, specific),
  "verdict": string starting with "This plan fails if" or "This incident is explained if",
  "keystoneId": string (id of the single most load-bearing assumption),
  "nodes": [{
    "id": "short-slug",
    "title": "≤ 6 words",
    "claim": "the actual claim, in one sentence",
    "kind": "goal" | "assumption" | "constraint" | "dependency" | "risk",
    "confidence": number 0-1 (how well-supported the claim is, NOT how important),
    "evidence": string[] (quotes or facts from the brief; empty if none),
    "counters": string[] (why this claim may be false),
    "failureMode": "what happens if this is wrong, concrete"
  }],
  "edges": [{
    "id": "e1",
    "from": "nodeId that must hold",
    "to": "nodeId that depends on it",
    "relation": "requires" | "supports" | "threatens"
  }]
}

Rules:
- 8 to 12 nodes. Exactly one kind=goal.
- Most nodes are assumptions. A few risks/constraints/dependencies.
- Edges point from foundation → dependent (from is load, to rests on it).
- The keystone is an assumption or dependency, never the goal, never a veneer.
- Confidence is epistemic, not rhetorical. Untested popular ideas get low confidence.
- No markdown. No extra keys.`;

function llmFrom(data: LlmInput): LlmInput {
  return { provider: data.provider, apiKey: data.apiKey };
}

export const aiStatus = createServerFn({ method: "GET" }).handler(async () => ({
  hosted: Boolean(process.env.GROQ_API_KEY?.trim() || process.env.XAI_API_KEY?.trim()),
}));

export const decomposeBrief = createServerFn({ method: "POST" })
  .validator((input: { brief: string } & LlmInput) => input)
  .handler(async ({ data }): Promise<DecomposeOk | Fail> => {
    const brief = (data.brief ?? "").trim().slice(0, 6000);
    if (brief.length < 40) return { ok: false, error: "Give Fathom a real brief — a plan, an architecture, or an incident." };
    try {
      const raw = await completeJson(DECOMPOSE_SYS, brief, 3500, llmFrom(data));
      return { ok: true, analysis: parseAnalysis(raw) };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Analysis failed";
      return { ok: false, error: message };
    }
  });

const STRESS_SYS = `You are an adversarial staff engineer. Stress-test ONE claim in a structure.
Attack it. Do not be polite. Use the rest of the graph as context for blast radius.
Return JSON:
{
  "status": "holding" | "yielded",
  "revisedConfidence": number 0-1,
  "counters": string[] (2-4 sharp attacks; if it holds, these are the best attacks that still failed),
  "cascadeIds": string[] (other node ids that are now at risk if this yielded; empty if holding),
  "note": string (one paragraph, specific),
  "revisedFailureMode": string
}
Yield if a competent skeptic would not ship on this claim. Hold only if the brief actually supports it.`;

export const stressNode = createServerFn({ method: "POST" })
  .validator((input: { brief: string; analysis: Analysis; nodeId: string } & LlmInput) => input)
  .handler(async ({ data }): Promise<StressOk | Fail> => {
    const node = data.analysis.nodes.find((n) => n.id === data.nodeId);
    if (!node) return { ok: false, error: "No such claim." };
    const payload = JSON.stringify(
      {
        brief: data.brief.slice(0, 3000),
        node,
        graph: {
          title: data.analysis.title,
          verdict: data.analysis.verdict,
          nodes: data.analysis.nodes.map((n) => ({
            id: n.id,
            title: n.title,
            kind: n.kind,
            confidence: n.confidence,
          })),
          edges: data.analysis.edges,
        },
      },
      null,
      0,
    );
    try {
      const raw = (await completeJson(STRESS_SYS, payload, 1200, llmFrom(data))) as Record<string, unknown>;
      const status = raw.status === "holding" ? "holding" : "yielded";
      const result: StressResult = {
        nodeId: node.id,
        status,
        revisedConfidence: asNum(raw.revisedConfidence, status === "holding" ? node.confidence : node.confidence * 0.4),
        counters: asStrArr(raw.counters),
        cascadeIds: asStrArr(raw.cascadeIds),
        note: asString(raw.note).slice(0, 600),
        revisedFailureMode: asString(raw.revisedFailureMode, node.failureMode).slice(0, 280),
      };
      return { ok: true, result };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Stress test failed";
      return { ok: false, error: message };
    }
  });

const WHATIF_SYS = `You flip ONE claim to false. Report the cascade through the graph.
Return JSON:
{
  "collapsedIds": string[] (nodes that no longer hold, including the flipped one),
  "survivingIds": string[] (nodes that still hold),
  "newKeystoneId": string | null,
  "summary": string,
  "verdict": string
}
Be conservative: only collapse nodes that structurally require the flipped claim.`;

export const whatIfNode = createServerFn({ method: "POST" })
  .validator((input: { analysis: Analysis; nodeId: string } & LlmInput) => input)
  .handler(async ({ data }): Promise<WhatIfOk | Fail> => {
    const node = data.analysis.nodes.find((n) => n.id === data.nodeId);
    if (!node) return { ok: false, error: "No such claim." };
    const payload = JSON.stringify({
      flipped: node,
      nodes: data.analysis.nodes.map((n) => ({
        id: n.id,
        title: n.title,
        kind: n.kind,
        claim: n.claim,
      })),
      edges: data.analysis.edges,
      keystoneId: data.analysis.keystoneId,
    });
    try {
      const raw = (await completeJson(WHATIF_SYS, payload, 1200, llmFrom(data))) as Record<string, unknown>;
      const collapsedIds = asStrArr(raw.collapsedIds);
      if (!collapsedIds.includes(node.id)) collapsedIds.unshift(node.id);
      const survivingIds = asStrArr(raw.survivingIds);
      const newKeystoneId =
        typeof raw.newKeystoneId === "string" && raw.newKeystoneId.length > 0 ? raw.newKeystoneId : null;
      const result: WhatIfResult = {
        flippedId: node.id,
        collapsedIds,
        survivingIds,
        newKeystoneId,
        summary: asString(raw.summary).slice(0, 500),
        verdict: asString(raw.verdict).slice(0, 320),
      };
      return { ok: true, result };
    } catch (err) {
      const message = err instanceof Error ? err.message : "What-if failed";
      return { ok: false, error: message };
    }
  });

export const saveTrace = createServerFn({ method: "POST" })
  .validator((input: { title: string; scenarioId?: string | null; brief: string; analysis: Analysis }) => input)
  .handler(async ({ data }): Promise<{ ok: true; id: string } | Fail> => {
    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();
      const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
      const title = (data.title || "Untitled").slice(0, 80);
      const brief = (data.brief || "").slice(0, 6000);
      const scenarioId = data.scenarioId ?? null;
      await sql.query(
        `insert into traces (id, title, scenario_id, brief, graph) values ($1, $2, $3, $4, $5::jsonb)`,
        [id, title, scenarioId, brief, JSON.stringify(data.analysis)],
      );
      return { ok: true, id };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save";
      return { ok: false, error: message };
    }
  });

export const loadTrace = createServerFn({ method: "GET" })
  .validator((input: { id: string }) => input)
  .handler(async ({ data }): Promise<
    { ok: true; title: string; scenarioId: string | null; brief: string; analysis: Analysis } | Fail
  > => {
    const id = (data.id || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 32);
    if (!id) return { ok: false, error: "Missing id" };
    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();
      const rows = await sql.query<{
        title: string;
        scenario_id: string | null;
        brief: string;
        graph: Analysis | string;
      }>(`select title, scenario_id, brief, graph from traces where id = $1`, [id]);
      const row = rows[0];
      if (!row) return { ok: false, error: "This trace does not exist." };
      const graph = typeof row.graph === "string" ? (JSON.parse(row.graph) as Analysis) : row.graph;
      return {
        ok: true,
        title: row.title,
        scenarioId: row.scenario_id,
        brief: row.brief,
        analysis: recompute(graph),
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not load";
      return { ok: false, error: message };
    }
  });
