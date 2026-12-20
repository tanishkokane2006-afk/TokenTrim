import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ReportView } from "@/components/ReportView";
import { getPublicReportBySlug } from "@/lib/db";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const fmtMoney = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicReportBySlug(slug);

  if (!data) {
    return {
      title: "Report Not Found",
    };
  }

  const { totals } = data.report;
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000"
  ).replace(/\/$/, "");
  const ogImageUrl = `${baseUrl}/r/${slug}/opengraph-image`;
  const title = `Save ${fmtMoney(totals.annualSavings)}/yr (${totals.savingsPct.toFixed(0)}% off) on LLM Spend`;
  const description = `Monthly LLM bill reduced from ${fmtMoney(totals.baselineCost)}/mo to ${fmtMoney(totals.finalCost)}/mo across ${data.report.lines.length} workload(s).`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `${baseUrl}/r/${slug}`,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function PublicReportPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getPublicReportBySlug(slug);

  if (!data) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-emerald-400 font-bold text-sm">
              T
            </span>
            <span className="font-bold text-slate-900 tracking-tight">TokenTrim</span>
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">
              by Meterline
            </span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 transition"
          >
            Check your own stack
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Public anonymized report · Created{" "}
            {new Date(data.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })}
          </span>
          <span>Email &amp; company information stripped</span>
        </div>

        <ReportView report={data.report} isPublicView />

        <div className="rounded-2xl bg-slate-900 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">Want to audit your own LLM bill?</h2>
            <p className="mt-1 text-sm text-slate-300">
              Run your models and token volumes through TokenTrim in 30 seconds — free, no login required.
            </p>
          </div>
          <Link
            href="/"
            className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 py-3 transition"
          >
            Check your own stack
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
    </div>
  );
}
