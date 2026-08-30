import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LoaderCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import { GraphCanvas } from "@/components/graph-canvas";
import { KeyPanel } from "@/components/key-panel";
import { NodeInspector } from "@/components/node-inspector";
import { KeystoneMark } from "@/components/site-nav";
import { StructuralStack } from "@/components/structural-stack";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { aiStatus, decomposeBrief, saveTrace, stressNode, whatIfNode } from "@/lib/fathom/api";
import { keystoneOf, recompute, formatPct } from "@/lib/fathom/metrics";
import {
  DEFAULT_PROVIDER,
  isProviderId,
  STORAGE_KEY,
  type LlmCreds,
} from "@/lib/fathom/providers";
import { SCENARIOS, scenarioById } from "@/lib/fathom/scenarios";
import type { Analysis } from "@/lib/fathom/types";
import { cn } from "@/lib/utils";

const STAGES = [
  "Reading the brief",
  "Listing claims",
  "Tracing dependencies",
  "Scoring blast radius",
  "Naming the keystone",
];

const EMPTY_CREDS: LlmCreds = { provider: DEFAULT_PROVIDER, apiKey: "" };

interface WorkbenchProps {
  initialScenarioId?: string | null;
  initialBrief?: string;
  initialAnalysis?: Analysis | null;
  shareId?: string | null;
}

export function Workbench({
  initialScenarioId = null,
  initialBrief = "",
  initialAnalysis = null,
  shareId = null,
}: WorkbenchProps) {
  const navigate = useNavigate();
  const [scenarioId, setScenarioId] = useState<string | null>(initialScenarioId);
  const [brief, setBrief] = useState(initialBrief);
  const [analysis, setAnalysis] = useState<Analysis | null>(initialAnalysis);
  const [selectedId, setSelectedId] = useState<string | null>(initialAnalysis?.keystoneId ?? null);
  const [busy, setBusy] = useState<"idle" | "decompose" | "stress" | "whatif">("idle");
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [cascadeIds, setCascadeIds] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"brief" | "structure" | "inspect">(
    initialAnalysis ? "structure" : "brief",
  );
  const [briefOpen, setBriefOpen] = useState(!initialAnalysis);
  const [shareSlug, setShareSlug] = useState<string | null>(shareId);
  const [creds, setCreds] = useState<LlmCreds>(EMPTY_CREDS);
  const [hosted, setHosted] = useState(false);
  const [credsReady, setCredsReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { provider?: unknown; apiKey?: unknown };
        setCreds({
          provider: isProviderId(parsed.provider) ? parsed.provider : DEFAULT_PROVIDER,
          apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
        });
      }
    } catch {
      /* ignore */
    }
    setCredsReady(true);
  }, []);

  useEffect(() => {
    if (!credsReady) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(creds));
  }, [creds, credsReady]);

  useEffect(() => {
    void aiStatus().then((s) => setHosted(s.hosted)).catch(() => setHosted(false));
  }, []);

  useEffect(() => {
    if (busy !== "decompose") return;
    setStage(0);
    const t = window.setInterval(() => {
      setStage((s) => (s < STAGES.length - 1 ? s + 1 : s));
    }, 900);
    return () => window.clearInterval(t);
  }, [busy]);

  const selected = useMemo(
    () => analysis?.nodes.find((n) => n.id === selectedId) ?? null,
    [analysis, selectedId],
  );
  const keystone = analysis ? keystoneOf(analysis) : undefined;
  const scenario = scenarioId ? scenarioById(scenarioId) : undefined;
  const llm = { provider: creds.provider, apiKey: creds.apiKey.trim() };

  function loadScenario(id: string) {
    const s = scenarioById(id);
    if (!s) return;
    setScenarioId(s.id);
    setBrief(s.brief);
    setAnalysis(s.analysis);
    setSelectedId(s.analysis.keystoneId);
    setCascadeIds([]);
    setNote(null);
    setError(null);
    setShareSlug(null);
    setBriefOpen(false);
    setMobileTab("structure");
  }

  function reset() {
    setScenarioId(null);
    setBrief("");
    setAnalysis(null);
    setSelectedId(null);
    setCascadeIds([]);
    setNote(null);
    setError(null);
    setShareSlug(null);
    setBriefOpen(true);
    setMobileTab("brief");
    void navigate({ to: "/lab", search: {} });
  }

  async function runDecompose() {
    if (brief.trim().length < 40) {
      setError("Give Fathom a real brief — a plan, an architecture, or an incident.");
      return;
    }
    setBusy("decompose");
    setError(null);
    setNote(null);
    setCascadeIds([]);
    const res = await decomposeBrief({ data: { brief, ...llm } });
    setBusy("idle");
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setAnalysis(res.analysis);
    setSelectedId(res.analysis.keystoneId);
    setShareSlug(null);
    setBriefOpen(false);
    setMobileTab("structure");
  }

  async function runStress() {
    if (!analysis || !selected) return;
    setBusy("stress");
    setError(null);
    const res = await stressNode({ data: { brief, analysis, nodeId: selected.id, ...llm } });
    setBusy("idle");
    if (!res.ok) {
      setError(res.error);
      toast.error(res.error);
      return;
    }
    const next = recompute({
      ...analysis,
      nodes: analysis.nodes.map((n) => {
        if (n.id !== selected.id) return n;
        return {
          ...n,
          status: res.result.status,
          confidence: res.result.revisedConfidence,
          counters: res.result.counters.length ? res.result.counters : n.counters,
          failureMode: res.result.revisedFailureMode || n.failureMode,
        };
      }),
    });
    setAnalysis(next);
    setCascadeIds(res.result.cascadeIds);
    setNote(res.result.note);
    toast(res.result.status === "yielded" ? "Claim yielded under load." : "Claim is holding — for now.");
  }

  async function runWhatIf() {
    if (!analysis || !selected) return;
    setBusy("whatif");
    setError(null);
    const res = await whatIfNode({ data: { analysis, nodeId: selected.id, ...llm } });
    setBusy("idle");
    if (!res.ok) {
      setError(res.error);
      toast.error(res.error);
      return;
    }
    const collapsed = new Set(res.result.collapsedIds);
    const next = recompute({
      ...analysis,
      keystoneId: res.result.newKeystoneId ?? analysis.keystoneId,
      summary: res.result.summary || analysis.summary,
      verdict: res.result.verdict || analysis.verdict,
      nodes: analysis.nodes.map((n) =>
        collapsed.has(n.id) ? { ...n, status: "yielded" as const, confidence: Math.min(n.confidence, 0.2) } : n,
      ),
    });
    setAnalysis(next);
    setCascadeIds(res.result.collapsedIds);
    setNote(res.result.summary);
    toast("Cascade applied.");
  }

  async function share() {
    if (!analysis) return;
    const res = await saveTrace({
      data: {
        title: analysis.title,
        scenarioId,
        brief,
        analysis,
      },
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setShareSlug(res.id);
    const url = `${window.location.origin}/t/${res.id}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Share link copied.");
    } catch {
      toast.success("Trace saved.");
    }
    void navigate({ to: "/t/$slug", params: { slug: res.id } });
  }

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 md:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="flex items-center gap-2 text-fg">
            <KeystoneMark className="size-6" />
            <span className="hidden font-display text-lg sm:inline">Fathom</span>
          </Link>
          {analysis && (
            <p className="truncate font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
              {analysis.domain} · {analysis.title}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            className="hidden h-11 lg:flex"
            onClick={() => setBriefOpen((v) => !v)}
          >
            Brief
          </Button>
          <Button variant="secondary" size="sm" className="size-11 sm:h-11 sm:w-auto sm:px-3" onClick={() => void share()} disabled={!analysis}>
            <Share2 className="size-3.5" />
            <span className="hidden sm:inline">Share</span>
          </Button>
          <Button size="sm" className="h-11 px-4" onClick={reset}>
            New
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside
          className={cn(
            "hidden w-[320px] shrink-0 flex-col border-r border-border bg-surface lg:flex",
            !briefOpen && "lg:hidden",
          )}
        >
          <BriefPanel
            brief={brief}
            setBrief={setBrief}
            scenarioId={scenarioId}
            onPick={loadScenario}
            onRun={() => void runDecompose()}
            busy={busy === "decompose"}
            error={error}
            creds={creds}
            onCreds={setCreds}
            hosted={hosted}
          />
        </aside>

        <main className="relative flex min-w-0 flex-1 flex-col">
          {analysis ? (
            <>
              <div className="hidden min-h-0 flex-1 md:block">
                <GraphCanvas
                  analysis={analysis}
                  selectedId={selectedId}
                  onSelect={(id) => {
                    setSelectedId(id);
                    setMobileTab("inspect");
                  }}
                  cascadeIds={cascadeIds}
                />
              </div>
              <div className="flex-1 overflow-y-auto p-4 md:hidden">
                {mobileTab === "brief" ? (
                  <BriefPanel
                    brief={brief}
                    setBrief={setBrief}
                    scenarioId={scenarioId}
                    onPick={loadScenario}
                    onRun={() => void runDecompose()}
                    busy={busy === "decompose"}
                    error={error}
                    creds={creds}
                    onCreds={setCreds}
                    hosted={hosted}
                  />
                ) : mobileTab === "inspect" ? (
                  <NodeInspector
                    analysis={analysis}
                    node={selected}
                    busy={busy !== "idle"}
                    onStress={() => void runStress()}
                    onWhatIf={() => void runWhatIf()}
                  />
                ) : (
                  <StructuralStack
                    analysis={analysis}
                    selectedId={selectedId}
                    onSelect={(id) => {
                      setSelectedId(id);
                      setMobileTab("inspect");
                    }}
                  />
                )}
              </div>
              {keystone && (
                <div className="hidden border-t border-border px-5 py-3 md:block">
                  <div className="flex items-center justify-between gap-4">
                    <p className="min-w-0 truncate text-sm text-muted">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">Keystone </span>
                      {keystone.title}
                      <span className="text-faint"> — {analysis.verdict}</span>
                    </p>
                    <div className="flex shrink-0 items-center gap-3 font-mono text-[11px] tabular-nums text-muted">
                      <span>Risk {formatPct(analysis.structuralRisk)}</span>
                      <span>{analysis.nodes.length} claims</span>
                      {shareSlug && <span className="text-faint">{shareSlug}</span>}
                    </div>
                  </div>
                  {scenario?.knownLoad && (
                    <p className="mt-2 max-w-4xl text-xs leading-relaxed text-faint">{scenario.knownLoad}</p>
                  )}
                </div>
              )}
            </>
          ) : (
            <EmptyLab
              busy={busy === "decompose"}
              stage={stage}
              onPick={loadScenario}
              brief={brief}
              setBrief={setBrief}
              onRun={() => void runDecompose()}
              error={error}
              creds={creds}
              onCreds={setCreds}
              hosted={hosted}
            />
          )}
          {note && analysis && (
            <div className="pointer-events-none absolute bottom-16 left-1/2 hidden w-[min(560px,calc(100%-2rem))] -translate-x-1/2 md:block">
              <p className="pointer-events-auto rounded-md bg-raised/95 px-4 py-3 text-sm text-muted shadow-[var(--shadow-border)]">
                {note}
              </p>
            </div>
          )}
        </main>

        {analysis && (
          <aside className="hidden w-[360px] shrink-0 border-l border-border bg-surface xl:block">
            <NodeInspector
              analysis={analysis}
              node={selected}
              busy={busy !== "idle"}
              onStress={() => void runStress()}
              onWhatIf={() => void runWhatIf()}
            />
          </aside>
        )}
      </div>

      {analysis && (
        <div className="grid grid-cols-3 border-t border-border md:hidden">
          {(
            [
              ["brief", "Brief"],
              ["structure", "Structure"],
              ["inspect", "Inspect"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={cn("h-12 text-sm", mobileTab === id ? "text-fg" : "text-muted")}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function BriefPanel({
  brief,
  setBrief,
  scenarioId,
  onPick,
  onRun,
  busy,
  error,
  creds,
  onCreds,
  hosted,
}: {
  brief: string;
  setBrief: (v: string) => void;
  scenarioId: string | null;
  onPick: (id: string) => void;
  onRun: () => void;
  busy: boolean;
  error: string | null;
  creds: LlmCreds;
  onCreds: (c: LlmCreds) => void;
  hosted: boolean;
}) {
  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="px-4 pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">Prepared cases</p>
        <div className="mt-2 flex flex-col gap-1">
          {SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onPick(s.id)}
              className={cn(
                "min-h-11 rounded-sm px-2 py-2 text-left text-sm transition-colors duration-150",
                scenarioId === s.id ? "bg-raised text-fg" : "text-muted hover:text-fg",
              )}
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 flex min-h-0 flex-1 flex-col px-4 pb-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">Or paste a brief</p>
        <Textarea
          className="mt-2 min-h-32 flex-1"
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          placeholder="A design, an incident writeup, an AI-generated plan. Do not paste secrets."
        />
        <div className="mt-4">
          <KeyPanel creds={creds} onChange={onCreds} hosted={hosted} />
        </div>
        {error && <p className="mt-2 text-sm text-yield">{error}</p>}
        <Button className="mt-3 w-full" onClick={onRun} disabled={busy}>
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {busy ? "Extracting structure" : "Decompose"}
        </Button>
      </div>
    </div>
  );
}

function EmptyLab({
  busy,
  stage,
  onPick,
  brief,
  setBrief,
  onRun,
  error,
  creds,
  onCreds,
  hosted,
}: {
  busy: boolean;
  stage: number;
  onPick: (id: string) => void;
  brief: string;
  setBrief: (v: string) => void;
  onRun: () => void;
  error: string | null;
  creds: LlmCreds;
  onCreds: (c: LlmCreds) => void;
  hosted: boolean;
}) {
  return (
    <div className="relative flex flex-1 flex-col overflow-y-auto">
      <div className="pointer-events-none absolute inset-0 grid-paper opacity-50" />
      {busy ? (
        <div className="relative flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Working</p>
          <p className="mt-3 font-display text-3xl text-fg">{STAGES[stage]}</p>
          <div className="mx-auto mt-6 h-px w-48 overflow-hidden bg-raised">
            <div className="shimmer h-full w-full" />
          </div>
        </div>
      ) : (
        <div className="relative mx-auto grid w-full max-w-5xl gap-10 px-5 py-12 lg:grid-cols-[1fr_1fr] lg:py-16">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Lab</p>
            <h1 className="mt-2 font-display text-4xl leading-tight text-fg">Open a case, or paste a brief.</h1>
            <p className="mt-3 text-sm text-muted">
              Prepared cases need no key — they were written against a failure we already knew. A custom brief uses a model key.
            </p>
            <ul className="mt-8 space-y-2">
              {SCENARIOS.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onPick(s.id)}
                    className="flex w-full min-h-14 items-center justify-between rounded-md bg-surface px-4 py-3 text-left shadow-[var(--shadow-border)] transition-[box-shadow] duration-150 hover:shadow-[var(--shadow-border-hover)]"
                  >
                    <span>
                      <span className="block text-sm text-fg">{s.title}</span>
                      <span className="text-xs text-muted">{s.kicker}</span>
                    </span>
                    <Badge variant="outline">{s.minutes}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:pt-16">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">Or paste a brief</p>
            <Textarea
              className="mt-2 min-h-40"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="A design, an incident writeup, an AI-generated plan. Do not paste secrets."
            />
            <div className="mt-4">
              <KeyPanel creds={creds} onChange={onCreds} hosted={hosted} />
            </div>
            {error && <p className="mt-2 text-sm text-yield">{error}</p>}
            <Button className="mt-3 w-full" onClick={onRun}>
              Decompose
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
