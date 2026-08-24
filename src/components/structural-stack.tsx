import { formatPct } from "@/lib/fathom/metrics";
import { KIND_LABEL, type Analysis } from "@/lib/fathom/types";
import { cn } from "@/lib/utils";

export function StructuralStack({
  analysis,
  selectedId,
  onSelect,
}: {
  analysis: Analysis;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const nodes = [...analysis.nodes].sort((a, b) => {
    if (a.id === analysis.keystoneId) return -1;
    if (b.id === analysis.keystoneId) return 1;
    return b.blastRadius - a.blastRadius;
  });

  return (
    <ol className="flex flex-col gap-2">
      {nodes.map((n) => {
        const keystone = n.id === analysis.keystoneId;
        return (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => onSelect(n.id)}
              className={cn(
                "flex w-full min-h-14 items-center gap-3 rounded-md bg-surface px-3 py-3 text-left shadow-[var(--shadow-border)] transition-[box-shadow] duration-150",
                selectedId === n.id &&
                  "shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-accent)_70%,transparent)]",
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
                    {keystone ? "Keystone" : KIND_LABEL[n.kind]}
                  </span>
                  {n.status === "yielded" && (
                    <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-yield">Yielded</span>
                  )}
                </div>
                <p className="truncate text-sm text-fg">{n.title}</p>
              </div>
              <div className="w-16 shrink-0">
                <div className="h-0.5 overflow-hidden rounded-full bg-raised">
                  <div
                    className={cn("h-full", keystone ? "bg-accent" : "bg-muted")}
                    style={{ width: `${Math.round(n.blastRadius * 100)}%` }}
                  />
                </div>
                <p className="mt-1 text-right font-mono text-[10px] tabular-nums text-muted">
                  {formatPct(n.blastRadius)}
                </p>
              </div>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
