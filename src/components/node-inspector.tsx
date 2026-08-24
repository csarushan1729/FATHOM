import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { KIND_LABEL, STATUS_LABEL, type Analysis, type ClaimNode } from "@/lib/fathom/types";
import { formatPct } from "@/lib/fathom/metrics";
import { cn } from "@/lib/utils";

interface NodeInspectorProps {
  analysis: Analysis;
  node: ClaimNode | null;
  busy: boolean;
  onStress: () => void;
  onWhatIf: () => void;
}

export function NodeInspector({ analysis, node, busy, onStress, onWhatIf }: NodeInspectorProps) {
  if (!node) {
    return (
      <div className="flex h-full flex-col justify-center px-5 py-6 text-sm text-muted">
        <p>Select a claim to inspect its evidence, blast radius, and failure mode.</p>
      </div>
    );
  }

  const isKeystone = node.id === analysis.keystoneId;
  const dependents = analysis.edges.filter((e) => e.from === node.id).length;

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 px-5 pt-5">
        <Badge variant={isKeystone ? "steel" : "default"}>{isKeystone ? "Keystone" : KIND_LABEL[node.kind]}</Badge>
        <Badge
          variant={
            node.status === "yielded" ? "yield" : node.status === "holding" ? "hold" : "outline"
          }
        >
          {STATUS_LABEL[node.status]}
        </Badge>
      </div>
      <div className="px-5 pt-3">
        <h2 className="font-display text-2xl leading-tight text-fg">{node.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{node.claim}</p>
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-px border-y border-border bg-border">
        <Stat label="Confidence" value={formatPct(node.confidence)} />
        <Stat label="Blast" value={formatPct(node.blastRadius)} />
        <Stat label="Depends" value={String(dependents)} />
      </dl>

      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <Block title="If this is wrong">{node.failureMode || "Not specified."}</Block>
        {node.evidence.length > 0 && (
          <Block title="Evidence">
            <ul className="space-y-1.5">
              {node.evidence.map((e) => (
                <li key={e} className="text-sm text-muted">
                  {e}
                </li>
              ))}
            </ul>
          </Block>
        )}
        {node.counters.length > 0 && (
          <Block title="Counters">
            <ul className="space-y-1.5">
              {node.counters.map((e) => (
                <li key={e} className="text-sm text-muted">
                  {e}
                </li>
              ))}
            </ul>
          </Block>
        )}
      </div>

      <div className="flex gap-2 border-t border-border p-4">
        <Button className="flex-1" onClick={onStress} disabled={busy}>
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : null}
          Stress test
        </Button>
        <Button variant="secondary" className="flex-1" onClick={onWhatIf} disabled={busy}>
          What if false
        </Button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface px-3 py-3">
      <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">{label}</dt>
      <dd className="mt-1 font-mono text-lg tabular-nums text-fg">{value}</dd>
    </div>
  );
}

function Block({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn(className)}>
      <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">{title}</h3>
      <div className="mt-2 text-sm leading-relaxed text-fg">{children}</div>
    </section>
  );
}
