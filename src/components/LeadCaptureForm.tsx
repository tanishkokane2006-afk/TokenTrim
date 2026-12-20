"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Mail, Send } from "lucide-react";
import type { SpendBand, WorkloadLine } from "@/lib/types";

interface LeadCaptureFormProps {
  workloads: WorkloadLine[];
  defaultNotifyPriceDrops: boolean;
  focusTriggerCount?: number;
}

export function LeadCaptureForm({
  workloads,
  defaultNotifyPriceDrops,
  focusTriggerCount = 0,
}: LeadCaptureFormProps) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState<SpendBand | "">("");
  const [notifyPriceDrops, setNotifyPriceDrops] = useState(defaultNotifyPriceDrops);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    reportUrl: string;
    reportPath: string;
    emailSent: boolean;
    emailNote?: string;
    storage: "postgres" | "memory";
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setNotifyPriceDrops(defaultNotifyPriceDrops);
  }, [defaultNotifyPriceDrops]);

  useEffect(() => {
    if (focusTriggerCount > 0) {
      setNotifyPriceDrops(true);
      const input = document.getElementById("lead-email-input");
      input?.focus();
    }
  }, [focusTriggerCount]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          company,
          role,
          monthlySpendBand: monthlySpendBand || undefined,
          notifyPriceDrops,
          workloads,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        reportUrl?: string;
        reportPath?: string;
        emailSent?: boolean;
        emailNote?: string;
        storage?: "postgres" | "memory";
      };

      if (!res.ok || !data.ok || !data.reportUrl || !data.reportPath) {
        setError(data.error ?? "Failed to save report. Please try again.");
        return;
      }

      setResult({
        reportUrl: data.reportUrl,
        reportPath: data.reportPath,
        emailSent: Boolean(data.emailSent),
        emailNote: data.emailNote,
        storage: data.storage ?? "memory",
      });
    } catch {
      setError("Network error while saving your report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.reportUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section
      id="save-share-section"
      aria-labelledby="save-share-heading"
      className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm"
    >
      <div className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          Optional — Save & Share Report
        </span>
        <h3 id="save-share-heading" className="mt-1 text-xl font-bold text-slate-900">
          Email this breakdown & generate a shareable URL
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Get a permanent link with an auto-generated summary card for Slack or your CTO. Your email and company are stripped from the public page.
        </p>
      </div>

      {result ? (
        <div className="mt-5 rounded-xl bg-emerald-50 border border-emerald-200 p-5 space-y-3">
          <p className="text-sm font-bold text-emerald-900">
            Report saved and ready to share
          </p>
          <p className="text-xs text-emerald-800">
            {result.emailSent
              ? `We emailed your report link to ${email}.`
              : `Public link generated (${result.emailNote ?? "email delivery skipped in local dev mode"}).`}
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              readOnly
              aria-label="Shareable report URL"
              value={result.reportUrl}
              className="flex-1 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-800 font-mono"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold px-4 py-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy URL
                </>
              )}
            </button>
            <Link
              href={result.reportPath}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold px-4 py-2 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              Open public link
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="lead-email-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Work Email <span className="text-rose-600">*</span>
            </label>
            <input
              id="lead-email-input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@company.com"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="lead-company-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Company (optional, hidden on public link)
            </label>
            <input
              id="lead-company-input"
              type="text"
              maxLength={120}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Acme AI"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="lead-role-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Role (optional)
            </label>
            <input
              id="lead-role-input"
              type="text"
              maxLength={120}
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="CTO / Head of AI"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="lead-spend-band"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Current Monthly LLM Spend (optional)
            </label>
            <select
              id="lead-spend-band"
              value={monthlySpendBand}
              onChange={(e) => setMonthlySpendBand(e.target.value as SpendBand | "")}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900"
            >
              <option value="">Prefer not to say</option>
              <option value="under_500">Under $500 / mo</option>
              <option value="500_to_2k">$500 – $2,000 / mo</option>
              <option value="2k_to_10k">$2,000 – $10,000 / mo</option>
              <option value="10k_to_50k">$10,000 – $50,000 / mo</option>
              <option value="over_50k">$50,000+ / mo</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
            <input
              id="lead-price-drop"
              type="checkbox"
              checked={notifyPriceDrops}
              onChange={(e) => setNotifyPriceDrops(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            />
            <label htmlFor="lead-price-drop" className="text-sm text-slate-700">
              Tell me when providers cut prices or launch cheaper tiers for my stack
            </label>
          </div>

          {error ? (
            <div
              role="alert"
              className="sm:col-span-2 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-800"
            >
              {error}
            </div>
          ) : null}

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold text-sm px-5 py-3 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Generating report link..." : "Email Report & Get Share Link"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
