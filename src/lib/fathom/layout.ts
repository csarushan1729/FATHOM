import type { Analysis, ClaimEdge } from "./types";

export interface LaidNode {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  level: number;
}

export interface GraphLayout {
  nodes: LaidNode[];
  width: number;
  height: number;
}

const NODE_W = 196;
const NODE_H = 88;
const GAP_X = 72;
const GAP_Y = 36;

export function layoutGraph(analysis: Analysis): GraphLayout {
  const ids = analysis.nodes.map((n) => n.id);
  const idSet = new Set(ids);
  const edges = analysis.edges.filter((e) => idSet.has(e.from) && idSet.has(e.to));

  const incoming = new Map<string, string[]>();
  const outgoing = new Map<string, string[]>();
  for (const id of ids) {
    incoming.set(id, []);
    outgoing.set(id, []);
  }
  for (const e of edges) {
    incoming.get(e.to)!.push(e.from);
    outgoing.get(e.from)!.push(e.to);
  }

  const level = new Map<string, number>();
  const visiting = new Set<string>();
  const memo = new Set<string>();

  function depth(id: string): number {
    if (level.has(id) && memo.has(id)) return level.get(id)!;
    if (visiting.has(id)) return level.get(id) ?? 0;
    visiting.add(id);
    const ins = incoming.get(id) ?? [];
    const d = ins.length === 0 ? 0 : Math.max(...ins.map(depth)) + 1;
    level.set(id, d);
    visiting.delete(id);
    memo.add(id);
    return d;
  }

  for (const id of ids) depth(id);

  const maxLevel = Math.max(0, ...[...level.values()]);
  const columns: string[][] = Array.from({ length: maxLevel + 1 }, () => []);
  for (const id of ids) columns[level.get(id) ?? 0].push(id);

  // Barycenter ordering, two passes
  for (let pass = 0; pass < 2; pass++) {
    for (let c = 1; c <= maxLevel; c++) {
      columns[c].sort((a, b) => bary(a, incoming, columns[c - 1]) - bary(b, incoming, columns[c - 1]));
    }
    for (let c = maxLevel - 1; c >= 0; c--) {
      columns[c].sort((a, b) => bary(a, outgoing, columns[c + 1]) - bary(b, outgoing, columns[c + 1]));
    }
  }

  const colHeights = columns.map((col) => col.length * NODE_H + Math.max(0, col.length - 1) * GAP_Y);
  const maxH = Math.max(NODE_H, ...colHeights);

  const laid: LaidNode[] = [];
  columns.forEach((col, c) => {
    const h = colHeights[c];
    const originY = (maxH - h) / 2;
    col.forEach((id, i) => {
      laid.push({
        id,
        x: c * (NODE_W + GAP_X),
        y: originY + i * (NODE_H + GAP_Y),
        w: NODE_W,
        h: NODE_H,
        level: c,
      });
    });
  });

  const width = (maxLevel + 1) * NODE_W + maxLevel * GAP_X;
  return { nodes: laid, width, height: maxH };
}

function bary(id: string, adj: Map<string, string[]>, neighborCol: string[]): number {
  const ns = (adj.get(id) ?? []).filter((n) => neighborCol.includes(n));
  if (ns.length === 0) return neighborCol.length / 2;
  return ns.reduce((s, n) => s + neighborCol.indexOf(n), 0) / ns.length;
}

export function edgePath(
  from: { x: number; y: number; w: number; h: number },
  to: { x: number; y: number; w: number; h: number },
): string {
  const x1 = from.x + from.w;
  const y1 = from.y + from.h / 2;
  const x2 = to.x;
  const y2 = to.y + to.h / 2;
  const dx = Math.max(48, (x2 - x1) / 2);
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}

export function findLaid(layout: GraphLayout, id: string): LaidNode | undefined {
  return layout.nodes.find((n) => n.id === id);
}

export { NODE_W, NODE_H };

export function relatedEdges(edges: ClaimEdge[], id: string): ClaimEdge[] {
  return edges.filter((e) => e.from === id || e.to === id);
}
