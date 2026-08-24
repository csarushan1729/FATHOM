import { createFileRoute, Link } from "@tanstack/react-router";
import { Workbench } from "@/components/workbench";
import { SiteNav } from "@/components/site-nav";
import { Button } from "@/components/ui/button";
import { loadTrace } from "@/lib/fathom/api";

export const Route = createFileRoute("/t/$slug")({
  loader: async ({ params }) => loadTrace({ data: { id: params.slug } }),
  component: TracePage,
});

function TracePage() {
  const data = Route.useLoaderData();
  const { slug } = Route.useParams();

  if (!data.ok) {
    return (
      <div className="min-h-dvh bg-bg text-fg">
        <SiteNav solid />
        <main className="mx-auto max-w-lg px-5 py-24 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Trace</p>
          <h1 className="mt-3 font-display text-4xl">This trace is gone.</h1>
          <p className="mt-3 text-muted">{data.error}</p>
          <Button className="mt-8" asChild>
            <Link to="/lab">Open the lab</Link>
          </Button>
        </main>
      </div>
    );
  }

  return (
    <Workbench
      initialScenarioId={data.scenarioId}
      initialBrief={data.brief}
      initialAnalysis={data.analysis}
      shareId={slug}
    />
  );
}
