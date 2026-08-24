import type { Analysis, ClaimNode } from "./types";

function dependentsOf(analysis: Analysis, id: string): Set<string> {
  const out = new Map<string, string[]>();
  for (const e of analysis.edges) {
    const list = out.get(e.from) ?? [];
    list.push(e.to);
    out.set(e.from, list);
  }
  const seen = new Set<string>();
  const stack = [...(out.get(id) ?? [])];
  while (stack.length) {
    const n = stack.pop()!;
    if (seen.has(n)) continue;
    seen.add(n);
    for (const nxt of out.get(n) ?? []) stack.push(nxt);
  }
  return seen;
}

export function recompute(analysis: Analysis): Analysis {
  const n = Math.max(analysis.nodes.length, 1);
  const nodes: ClaimNode[] = analysis.nodes.map((node) => {
    const dep = dependentsOf(analysis, node.id);
    const blast = Math.min(1, dep.size / Math.max(n - 1, 1));
    const loadBearing =
      node.id === analysis.keystoneId ||
      (blast >= 0.35 && (node.kind === "assumption" || node.kind === "dependency"));
    const veneer =
      blast < 0.18 && node.id !== analysis.keystoneId && node.kind !== "goal";
    let status = node.status;
    if (veneer && status === "untested") status = "veneer";
    if (!veneer && status === "veneer") status = "untested";
    return {
      ...node,
      blastRadius: Math.round(blast * 100) / 100,
      loadBearing,
      status,
    };
  });

  const keystone =
    nodes.find((x) => x.id === analysis.keystoneId) ??
    [...nodes].sort((a, b) => b.blastRadius - a.blastRadius)[0];

  const structuralRisk = keystone
    ? Math.round((keystone.blastRadius * (1 - keystone.confidence) + 0.15 * keystone.blastRadius) * 100) /
      100
    : 0;

  return {
    ...analysis,
    nodes,
    keystoneId: keystone?.id ?? analysis.keystoneId,
    structuralRisk: Math.min(1, Math.max(0, structuralRisk)),
  };
}

export function keystoneOf(analysis: Analysis): ClaimNode | undefined {
  return analysis.nodes.find((n) => n.id === analysis.keystoneId);
}

export function formatPct(n: number): string {
  return `${Math.round(n * 100)}`;
}
