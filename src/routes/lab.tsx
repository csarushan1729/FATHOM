import { createFileRoute } from "@tanstack/react-router";
import { Workbench } from "@/components/workbench";
import { scenarioById } from "@/lib/fathom/scenarios";

type LabSearch = {
  case?: string;
};

export const Route = createFileRoute("/lab")({
  validateSearch: (search: Record<string, unknown>): LabSearch => ({
    ...(typeof search.case === "string" ? { case: search.case } : {}),
  }),
  component: LabPage,
});

function LabPage() {
  const { case: caseId } = Route.useSearch();
  const scenario = scenarioById(caseId);
  return (
    <Workbench
      initialScenarioId={scenario?.id ?? null}
      initialBrief={scenario?.brief ?? ""}
      initialAnalysis={scenario?.analysis ?? null}
    />
  );
}
