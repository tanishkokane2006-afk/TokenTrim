import { Shield, Sparkles, Zap } from "lucide-react";
import { WorkloadOptimizer } from "@/components/WorkloadOptimizer";

const FAQ_ITEMS = [
  {
    q: "How accurate is this?",
    a: "Every baseline and optimized price is computed by a deterministic TypeScript engine using official Dec 2026 provider rate cards (input, output, cache write/read, and batch discounts). Routing and cache-hit assumptions are explicitly stated and never double-counted.",
  },
  {
    q: "Is my data stored?",
    a: "Your workload lines stay in your browser's localStorage until you choose to save or email a report. If you submit the optional save form, we store your workloads and email in Postgres—and strip email, company, and role from any public share URL.",
  },
  {
    q: "Why do you apply levers in a fixed order?",
    a: "Multiplying discounts independently exaggerates savings. We downgrade first, compute caching on the new model (not the replaced one), apply batch only to remaining non-cached tokens, route 35% easy real-time queries for 'good enough' workloads, and apply Meterline's 20% committed discount last.",
  },
  {
    q: "Will TokenTrim invent savings if my stack is already lean?",
    a: "No. If your projected savings are under $50/month, we tell you honestly and offer an optional price-drop alert instead of padding numbers.",
  },
  {
    q: "How does Meterline deliver the extra 20% committed discount?",
    a: "Meterline pools committed-use LLM capacity across customers and operates a low-latency routing gateway, passing a flat 20% discount off provider list rates with zero long-term lock-in for teams scaling past $1k/month.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-200 bg-white sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-emerald-400 font-bold text-sm">
              T
            </span>
            <span className="font-bold text-slate-900 tracking-tight">TokenTrim</span>
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">
              by Meterline
            </span>
          </div>
          <nav aria-label="Primary" className="flex items-center gap-4 text-xs sm:text-sm font-medium text-slate-600">
            <a href="#calculator" className="hover:text-slate-900">
              Optimizer
            </a>
            <a href="#faq" className="hover:text-slate-900">
              FAQ
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Free LLM Cost Audit · No Login Required
              </span>
              <h1 className="mt-4 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                Cut your LLM API bill without breaking quality
              </h1>
              <p className="mt-3 text-base sm:text-lg text-slate-600 leading-relaxed">
                Describe your workloads in plain English or enter volumes across 6 providers to get an instant, non-double-counted savings roadmap.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <a
                  href="#calculator"
                  className="inline-flex items-center justify-center rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm px-5 py-3 shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                >
                  Calculate LLM Savings
                </a>
                <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    100% deterministic cost math
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Shield className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    Official Dec 2026 rate cards
                  </span>
                </div>
              </div>

              <aside
                aria-label="Mocked customer testimonial"
                className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600"
              >
                <span className="inline-block rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-700 mr-2">
                  Mocked
                </span>
                &ldquo;TokenTrim showed we were burning $4,200/month on frontier models for simple ticket tagging. Switching models + batching cut our bill by 68% in an afternoon.&rdquo; — <em>VP Engineering, Seed-stage Support SaaS</em>
              </aside>
            </div>
          </div>
        </section>

        {/* Interactive Optimizer */}
        <section id="calculator" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <WorkloadOptimizer />
        </section>

        {/* FAQ */}
        <section id="faq" className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 pt-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
            <dl className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
              {FAQ_ITEMS.map((item) => (
                <div key={item.q} className="space-y-1.5">
                  <dt className="text-sm font-bold text-slate-900">{item.q}</dt>
                  <dd className="text-sm text-slate-600 leading-relaxed">{item.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <p>TokenTrim by Meterline — Deterministic LLM Cost Optimizer</p>
          <p>Rates verified 2026-12-16 · Email optional only after viewing results</p>
        </div>
      </footer>
    </div>
  );
}
