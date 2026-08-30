import { useEffect, useMemo, useRef, useState } from "react";
import { edgePath, layoutGraph } from "@/lib/fathom/layout";
import type { Analysis, ClaimNode } from "@/lib/fathom/types";
import { KIND_LABEL } from "@/lib/fathom/types";
import { formatPct } from "@/lib/fathom/metrics";
import { cn } from "@/lib/utils";

interface GraphCanvasProps {
  analysis: Analysis;
  selectedId: string | null;
  onSelect: (id: string) => void;
  cascadeIds?: string[];
  compact?: boolean;
  className?: string;
}

export function GraphCanvas({
  analysis,
  selectedId,
  onSelect,
  cascadeIds = [],
  compact = false,
  className,
}: GraphCanvasProps) {
  const layout = useMemo(() => layoutGraph(analysis), [analysis]);
  const byId = useMemo(() => new Map(analysis.nodes.map((n) => [n.id, n])), [analysis.nodes]);
  const laidById = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n])), [layout.nodes]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ x: 24, y: 32, k: 1 });
  const drag = useRef<{ x: number; y: number; vx: number; vy: number } | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const svgW = layout.width + 160;
    const svgH = layout.height + 160;
    const w = Math.max(el.clientWidth, 1);
    const h = Math.max(el.clientHeight, 1);
    const k = Math.min(1, (w - 8) / svgW, (h - 8) / svgH);
    setView({
      x: (w - svgW * k) / 2,
      y: (h - svgH * k) / 2,
      k,
    });
  }, [layout.width, layout.height, analysis.keystoneId]);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (compact) return;
    if ((e.target as HTMLElement).closest("[data-node]")) return;
    drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y };
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    setView((v) => ({
      ...v,
      x: drag.current!.vx + (e.clientX - drag.current!.x),
      y: drag.current!.vy + (e.clientY - drag.current!.y),
    }));
  }
  function onPointerUp() {
    drag.current = null;
  }
  function onWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (compact) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY > 0 ? 0.92 : 1.08;
    setView((v) => {
      const k = Math.min(1.8, Math.max(0.35, v.k * factor));
      const x = mx - ((mx - v.x) / v.k) * k;
      const y = my - ((my - v.y) / v.k) * k;
      return { x, y, k };
    });
  }

  const pad = 80;
  const svgW = layout.width + pad * 2;
  const svgH = layout.height + pad * 2;

  return (
    <div
      ref={wrapRef}
      className={cn(
        "relative h-full min-h-[320px] w-full overflow-hidden",
        compact ? "cursor-default" : "cursor-grab active:cursor-grabbing",
        className,
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onWheel={onWheel}
    >
      <div className="pointer-events-none absolute inset-0 grid-paper opacity-60" />
      {!compact && (
        <p className="pointer-events-none absolute bottom-3 left-4 z-10 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
          Conf = support in the brief · bar = blast · line weight follows conf
        </p>
      )}
      <svg
        className="absolute left-0 top-0 overflow-visible"
        width={svgW}
        height={svgH}
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`,
          transformOrigin: "0 0",
        }}
      >
        <defs>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="1.2" className="text-yield/70" />
          </pattern>
        </defs>
        <g transform={`translate(${pad}, ${pad})`}>
          {analysis.edges.map((e, i) => {
            const a = laidById.get(e.from);
            const b = laidById.get(e.to);
            const fromNode = byId.get(e.from);
            if (!a || !b) return null;
            const hot =
              selectedId === e.from ||
              selectedId === e.to ||
              cascadeIds.includes(e.from) ||
              cascadeIds.includes(e.to);
            const threaten = e.relation === "threatens";
            const conf = fromNode?.confidence ?? 0.4;
            const width = 0.7 + conf * 2.6;
            const opacity = hot ? 1 : 0.22 + conf * 0.7;
            return (
              <path
                key={e.id}
                d={edgePath(a, b)}
                fill="none"
                pathLength={1}
                className={cn(
                  !threaten && "edge-draw",
                  threaten ? "stroke-yield/70" : "stroke-border-strong",
                  hot && (threaten ? "stroke-yield" : "stroke-accent"),
                )}
                strokeWidth={hot ? Math.max(width, 1.8) : width}
                strokeDasharray={threaten ? "0.08 0.06" : undefined}
                opacity={opacity}
                style={{ animationDelay: `${Math.min(i * 70, 500)}ms` }}
              />
            );
          })}
          {layout.nodes.map((ln, i) => {
            const node = byId.get(ln.id);
            if (!node) return null;
            return (
              <foreignObject key={ln.id} x={ln.x} y={ln.y} width={ln.w} height={ln.h} overflow="visible">
                <NodeCard
                  node={node}
                  selected={selectedId === node.id}
                  keystone={analysis.keystoneId === node.id}
                  cascading={cascadeIds.includes(node.id)}
                  compact={compact}
                  delay={i * 40}
                  onSelect={onSelect}
                />
              </foreignObject>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

function NodeCard({
  node,
  selected,
  keystone,
  cascading,
  compact,
  delay,
  onSelect,
}: {
  node: ClaimNode;
  selected: boolean;
  keystone: boolean;
  cascading: boolean;
  compact: boolean;
  delay: number;
  onSelect: (id: string) => void;
}) {
  const yielded = node.status === "yielded";
  const veneer = node.status === "veneer";
  return (
    <button
      type="button"
      data-node={node.id}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        "node-card stagger-in flex h-full w-full flex-col items-start rounded-md bg-surface p-2.5 text-left shadow-[var(--shadow-border)]",
        selected && "shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-accent)_70%,transparent)]",
        keystone && !selected && "keystone-pulse",
        yielded && "bg-raised",
        cascading && "cascade-flash",
        veneer && "opacity-55",
      )}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
          {keystone ? "Keystone" : KIND_LABEL[node.kind]}
        </span>
        <span
          className="font-mono text-[10px] tabular-nums text-muted"
          title="Confidence: how well the brief actually supports this claim (not how important it is)"
        >
          {formatPct(node.confidence)}
          <span className="ml-1 text-[8px] uppercase tracking-[0.12em] text-faint">conf</span>
        </span>
      </div>
      <p className={cn("mt-1 line-clamp-2 text-[13px] font-medium leading-snug text-fg", compact && "line-clamp-2")}>
        {node.title}
      </p>
      <div className="mt-auto flex w-full items-center gap-2 pt-1.5">
        <div
          className="h-0.5 flex-1 overflow-hidden rounded-full bg-raised"
          title={`Blast radius ${formatPct(node.blastRadius)}: how much of the plan dies if this is wrong`}
        >
          <div
            className={cn("h-full rounded-full", yielded ? "bg-yield" : keystone ? "bg-accent" : "bg-muted")}
            style={{ width: `${Math.round(node.blastRadius * 100)}%` }}
          />
        </div>
        {yielded && (
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-yield">Yield</span>
        )}
      </div>
    </button>
  );
}
