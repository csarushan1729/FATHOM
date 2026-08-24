import { useEffect, useState } from "react";
import { GraphCanvas } from "@/components/graph-canvas";
import { FEATURED } from "@/lib/fathom/scenarios";
import { keystoneOf } from "@/lib/fathom/metrics";

export function HeroGraph() {
  const analysis = FEATURED.analysis;
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setSelected(analysis.keystoneId), 700);
    return () => window.clearTimeout(t);
  }, [analysis.keystoneId]);

  const keystone = keystoneOf(analysis);

  return (
    <div className="relative overflow-hidden rounded-xl bg-surface shadow-[var(--shadow-border)]">
      <div className="h-[min(520px,70vh)] w-full">
        <GraphCanvas analysis={analysis} selectedId={selected} onSelect={setSelected} compact />
      </div>
      {keystone && (
        <div className="border-t border-border px-5 py-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">This plan fails if</p>
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-fg md:text-base">{analysis.verdict.replace(/^This plan fails if\s*/i, "")}</p>
        </div>
      )}
    </div>
  );
}
