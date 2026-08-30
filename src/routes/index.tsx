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
        <section className="mx-auto max-w-6xl px-5 pb-12 pt-10 md:px-8 md:pt-16">
          <p className="stagger-in font-mono text-[11px] uppercase tracking-[0.2em] text-faint">
            A case, already run · no key
          </p>
          <h1
            className="stagger-in mt-4 max-w-4xl font-display text-[2.5rem] leading-[1.05] tracking-tight text-fg sm:text-6xl md:text-7xl"
            style={{ animationDelay: "80ms" }}
          >
            This plan fails if retrieval is wrong.
          </h1>
          <p
            className="stagger-in mt-6 max-w-xl text-base leading-relaxed text-muted md:text-lg"
            style={{ animationDelay: "160ms" }}
          >
            That is the load-bearing sentence in a real “we’ll just RAG it” design. Fathom named it.
            A chatbot would have given you twelve risks and no structure.
          </p>
          <div className="stagger-in mt-8 flex flex-wrap gap-3" style={{ animationDelay: "240ms" }}>
            <Button size="lg" asChild>
              <Link to="/lab" search={{ case: "rag" }}>
                Open this case
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/lab">Paste your own brief</Link>
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 md:px-8">
          <HeroGraph />
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 md:px-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">
            Why not paste this into ChatGPT
          </p>
          <h2 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-fg md:text-5xl">
            Chat lists what could go wrong. Fathom names what the plan is standing on.
          </h2>
          <div className="mt-10 grid gap-3 md:grid-cols-2">
            <Compare
              kicker="A chatbot"
              title="A new essay every time"
              points={[
                "Eight bullet risks, all plausible, none ranked.",
                "No map of which claim the others require.",
                "You cannot flip one sentence and watch the rest collapse.",
                "Tomorrow’s answer will not be this answer.",
              ]}
            />
            <Compare
              kicker="Fathom"
              title="A structure you can load"
              accent
              points={[
                "One named load-bearing claim — the keystone.",
                "A graph: this must hold for that to mean anything.",
                "Stress it. Flip it false. The cascade is the product.",
                "Prepared cases are authored against a failure we already knew.",
              ]}
            />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-20 md:px-8">
          <div className="grid gap-10 md:grid-cols-3 md:gap-8">
            <Step n="01" title="Map the claims">
              A brief becomes a directed graph. Goals, assumptions, constraints. Not a summary. Who is standing on whom.
            </Step>
            <Step n="02" title="Find the stone">
              One claim is carrying the rest. If it is wrong, you did not build the thing you think you built.
            </Step>
            <Step n="03" title="Put a load on it">
              Attack that claim. Then flip it false. Watch which other sentences die. That is the review.
            </Step>
          </div>
        </section>

        <section id="cases" className="mx-auto max-w-6xl px-5 pb-20 md:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-faint">Prepared cases · no key</p>
              <h2 className="mt-2 font-display text-4xl text-fg">Start from a failure we already knew.</h2>
              <p className="mt-3 max-w-xl text-sm text-muted">
                Each case was written against a load-bearing mistake a competent reviewer would name. If Fathom
                pointed somewhere else, we would have thrown the case out.
              </p>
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
                  className="flex h-full flex-col rounded-lg bg-surface p-5 shadow-[var(--shadow-border)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-border-hover)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Badge variant="outline">{s.kicker}</Badge>
                    <span className="font-mono text-[11px] tabular-nums text-faint">{s.minutes}</span>
                  </div>
                  <h3 className="mt-4 font-display text-2xl text-fg">{s.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm text-muted">{s.knownLoad}</p>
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
              Open a prepared case — no signup, no key. Paste your own brief when you want the instrument on a plan you already understand.
            </p>
            <Button className="mt-8" size="lg" asChild>
              <Link to="/lab" search={{ case: "rag" }}>
                Open the RAG case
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

function Compare({
  kicker,
  title,
  points,
  accent = false,
}: {
  kicker: string;
  title: string;
  points: string[];
  accent?: boolean;
}) {
  return (
    <div className={accent ? "rounded-lg bg-surface p-6 shadow-[var(--shadow-border)]" : "rounded-lg p-6"}>
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">{kicker}</p>
      <h3 className="mt-2 font-display text-2xl text-fg">{title}</h3>
      <ul className="mt-4 space-y-2">
        {points.map((p) => (
          <li key={p} className="text-sm leading-relaxed text-muted">
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}
