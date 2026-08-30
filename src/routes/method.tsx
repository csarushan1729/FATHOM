import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter, SiteNav } from "@/components/site-nav";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/method")({ component: MethodPage });

function MethodPage() {
  return (
    <div className="min-h-dvh bg-bg text-fg">
      <SiteNav solid />
      <article className="mx-auto max-w-2xl px-5 py-16 md:py-24">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-faint">Method</p>
        <h1 className="mt-3 font-display text-5xl leading-tight tracking-tight md:text-6xl">
          Fluency is not structure.
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-muted">
          A plan can be well-written and still rest on one untested stone. Models are unusually good at producing that kind of plan. So are people under time pressure. Fathom is a way of looking, not a way of generating more prose.
        </p>

        <Section k="01" title="Claims, not paragraphs">
          <p>
            Any design, incident writeup, or model answer is a set of claims. Some are goals. Some are constraints. Most are assumptions wearing the grammar of fact. Fathom forces the brief into a directed graph: this node must hold for that node to mean anything.
          </p>
        </Section>

        <Section k="02" title="Blast radius is not importance">
          <p>
            Importance is a feeling. Blast radius is a count: if this node is false, what fraction of the graph is unsupported. A colorful risk in the appendix can have blast near zero. A boring assumption about idempotency can take the product with it.
          </p>
        </Section>

        <Section k="03" title="Confidence is epistemic">
          <p>
            Confidence is not how loudly the brief states the claim. It is how well the brief actually supports it. An idea that “everyone does” and that has never been measured is low confidence, even if it is fashionable. Fathom will mark it that way on purpose.
          </p>
        </Section>

        <Section k="04" title="The keystone">
          <p>
            In an arch, the keystone is the wedge that converts a pile of stones into a structure. In a plan, it is the assumption with high blast and low support, on the path to the goal. If it yields, the rest of the document is decoration. Naming it is the whole product.
          </p>
        </Section>

        <Section k="05" title="Load, then cascade">
          <p>
            Stress-testing is an adversarial pass on a single node: would a competent skeptic ship on this? What-if is mechanical — flip the node to false and recompute what still stands. Neither is brainstorming. Both are closer to a proof load on a beam.
          </p>
        </Section>

        <Section k="06" title="What this is not">
          <p>
            Not a chatbot. Not a writing assistant. Not an eval harness, though it will make your evals less theatrical. It will not tell you what to build. It will tell you which sentence, if wrong, means you did not build it.
          </p>
        </Section>

        <Section k="07" title="Why not just ask a chatbot">
          <p>
            You can. You will get a fluent critique, a different one tomorrow, and no way to put a load on a single sentence. Fathom is not smarter prose. It is a graph, two numbers that people mix up (blast vs confidence), and a named keystone you can flip. If that is not worth more than a chat window, use the chat window.
          </p>
        </Section>

        <Section k="08" title="The cases are not demos. They are tests.">
          <p>
            Each prepared case was written against a failure a competent reviewer already knows: retrieval in RAG, idempotency in a booking agent, webhook identity in a double-charge, fail-open in a limiter, labels in a “we’ll fine-tune later” deck. If Fathom had named a veneer, we would have thrown the case out. That is the check. Live custom briefs are a model judgment — treat them as a first pass, then stress the stone yourself.
          </p>
        </Section>

        <div className="mt-14 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/lab" search={{ case: "rag" }}>
              Open a case
            </Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link to="/">Back</Link>
          </Button>
        </div>
      </article>
      <SiteFooter />
    </div>
  );
}

function Section({ k, title, children }: { k: string; title: string; children: ReactNode }) {
  return (
    <section className="mt-12 border-t border-border pt-8">
      <p className="font-mono text-[11px] tabular-nums text-faint">{k}</p>
      <h2 className="mt-2 font-display text-3xl text-fg">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-muted">{children}</div>
    </section>
  );
}
