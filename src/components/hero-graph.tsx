import { useEffect, useMemo, useState } from "react";
import { GraphCanvas } from "@/components/graph-canvas";
import { FEATURED } from "@/lib/fathom/scenarios";
import { keystoneOf } from "@/lib/fathom/metrics";

export function HeroGraph() {
  const analysis = FEATURED.analysis;
  const [selected, setSelected] = useState<string | null>(null);
  const [cascadeIds, setCascadeIds] = useState<string[]>([]);
  const [beat, setBeat] = useState<0 | 1 | 2>(0);

  const dependents = useMemo(() => {
    const id = analysis.keystoneId;
    return analysis.edges.filter((e) => e.from === id).map((e) => e.to);
  }, [analysis]);

  useEffect(() => {
    const timers = [
      window.setTimeout(() => {
        setSelected(analysis.keystoneId);
        setBeat(1);
      }, 700),
      window.setTimeout(() => {
        setCascadeIds([analysis.keystoneId, ...dependents]);
        setBeat(2);
      }, 2800),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [analysis.keystoneId, dependents]);

  const keystone = keystoneOf(analysis);
  const caption =
    beat === 0
      ? "A real RAG architecture, already decomposed."
      : beat === 1
        ? `The load-bearing claim is “${keystone?.title ?? "retrieval"}.” Everything else is decoration until this holds.`
        : "Flip it false and the citations, the grounding, and the sales deck go with it.";

  return (
    <div className="hero-vignette relative overflow-hidden rounded-xl shadow-[var(--shadow-border)]">
      <div className="h-[min(560px,72vh)] w-full">
        <GraphCanvas
          analysis={analysis}
          selectedId={selected}
          onSelect={setSelected}
          cascadeIds={cascadeIds}
          compact
        />
      </div>
      <div className="border-t border-border px-5 py-4 md:px-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
          {beat === 2 ? "Cascade" : beat === 1 ? "Named" : "Prepared case"}
        </p>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-fg md:text-base">{caption}</p>
      </div>
    </div>
  );
}
