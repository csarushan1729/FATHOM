import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { HeroGraph } from "@/components/hero-graph";
import { SiteFooter, SiteNav } from "@/components/site-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SCENARIOS } from "@/lib/fathom/scenarios";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <div className="min-h-dvh bg-bg text-fg">
      <SiteNav />
      <main>
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-10 md:px-8 md:pt-16">
          <p className="stagger-in font-mono text-[11px] uppercase tracking-[0.2em] text-faint">
            Structural analysis
          </p>
          <h1
            className="stagger-in mt-4 max-w-3xl font-display text-[2.6rem] leading-[1.05] tracking-tight text-fg sm:text-6xl md:text-7xl"
            style={{ animationDelay: "80ms" }}
          >
            Find the assumption that collapses the system.
          </h1>
          <p
            className="stagger-in mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg"
            style={{ animationDelay: "160ms" }}
          >
            Every plan is an arch. Most of the stones are decoration. One of them is the keystone.
            Fathom extracts the claim graph, scores blast radius, and names the load-bearing assumption.
          </p>
          <div className="stagger-in mt-8 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
            <Button size="lg" asChild>
              <Link to="/lab" search={{ case: "rag" }}>
                Open a case
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/lab">Analyze a brief</Link>
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 md:px-8">
          <HeroGraph />
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 md:px-8">
          <div className="grid gap-10 md:grid-cols-3 md:gap-8">
            <Step n="01" title="Decompose">
              A brief becomes a directed graph of claims — goals, assumptions, constraints, dependencies, risks. Not a summary. A structure.
            </Step>
            <Step n="02" title="Measure">
              Blast radius is how much of the plan dies if a node is wrong. Confidence is how well the brief actually supports it. They are not the same number.
            </Step>
            <Step n="03" title="Load">
              Stress-test a claim. Flip it false and watch the cascade. The keystone is the node whose failure is the product.
            </Step>
          </div>
        </section>

        <section id="cases" className="mx-auto max-w-6xl px-5 pb-20 md:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Prepared cases</p>
              <h2 className="mt-2 font-display text-4xl text-fg">Start from a real argument.</h2>
            </div>
            <Link to="/method" className="hidden text-sm text-muted hover:text-fg sm:inline">
              Read the method
            </Link>
          </div>
          <ul className="mt-8 grid gap-3 md:grid-cols-2">
            {SCENARIOS.map((s) => (
              <li key={s.id}>
                <Link
                  to="/lab"
                  search={{ case: s.id }}
                  className="flex h-full flex-col rounded-lg bg-surface p-5 shadow-[var(--shadow-border)] transition-[box-shadow] duration-150 hover:shadow-[var(--shadow-border-hover)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Badge variant="outline">{s.kicker}</Badge>
                    <span className="font-mono text-[11px] tabular-nums text-faint">{s.minutes}</span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl text-fg">{s.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-muted">{s.analysis.verdict}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto max-w-6xl px-5 py-16 md:px-8">
            <h2 className="max-w-2xl font-display text-4xl leading-tight text-fg md:text-5xl">
              Chat hides structure. Structure is the job.
            </h2>
            <p className="mt-5 max-w-xl text-muted">
              Fluent plans from models — and from people — rest on untested load. Fathom is an instrument for the review, the incident, and the design that has to actually stand.
            </p>
            <Button className="mt-8" size="lg" asChild>
              <Link to="/lab">
                Open the lab
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <div>
      <p className="font-mono text-[11px] tabular-nums text-faint">{n}</p>
      <h3 className="mt-2 font-display text-2xl text-fg">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted">{children}</p>
    </div>
  );
}
