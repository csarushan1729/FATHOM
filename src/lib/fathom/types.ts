export type NodeKind = "goal" | "assumption" | "constraint" | "dependency" | "risk";
export type NodeStatus = "untested" | "holding" | "yielded" | "veneer";
export type EdgeRelation = "requires" | "supports" | "threatens";

export interface ClaimNode {
  id: string;
  title: string;
  claim: string;
  kind: NodeKind;
  confidence: number;
  blastRadius: number;
  loadBearing: boolean;
  status: NodeStatus;
  evidence: string[];
  counters: string[];
  failureMode: string;
}

export interface ClaimEdge {
  id: string;
  from: string;
  to: string;
  relation: EdgeRelation;
}

export interface Analysis {
  title: string;
  domain: string;
  summary: string;
  verdict: string;
  keystoneId: string;
  nodes: ClaimNode[];
  edges: ClaimEdge[];
  structuralRisk: number;
}

export interface Scenario {
  id: string;
  title: string;
  kicker: string;
  domain: string;
  minutes: string;
  brief: string;
  analysis: Analysis;
}

export interface StressResult {
  nodeId: string;
  status: "holding" | "yielded";
  revisedConfidence: number;
  counters: string[];
  cascadeIds: string[];
  note: string;
  revisedFailureMode: string;
}

export interface WhatIfResult {
  flippedId: string;
  collapsedIds: string[];
  survivingIds: string[];
  newKeystoneId: string | null;
  summary: string;
  verdict: string;
}

export const KIND_LABEL: Record<NodeKind, string> = {
  goal: "Goal",
  assumption: "Assumption",
  constraint: "Constraint",
  dependency: "Dependency",
  risk: "Risk",
};

export const STATUS_LABEL: Record<NodeStatus, string> = {
  untested: "Untested",
  holding: "Holding",
  yielded: "Yielded",
  veneer: "Veneer",
};
