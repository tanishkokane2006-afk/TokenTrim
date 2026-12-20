import { ImageResponse } from "next/og";
import { getPublicReportBySlug } from "@/lib/db";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const fmtMoney = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

export default async function OgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicReportBySlug(slug);

  const annualSavings = data ? fmtMoney(data.report.totals.annualSavings) : "$0";
  const baseline = data ? fmtMoney(data.report.totals.baselineCost) : "$0";
  const optimized = data ? fmtMoney(data.report.totals.finalCost) : "$0";
  const pct = data ? `${data.report.totals.savingsPct.toFixed(0)}%` : "0%";
  const workloadCount = data ? data.report.lines.length : 0;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#ffffff",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: "#10b981",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              T
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "24px", fontWeight: 700 }}>TokenTrim</span>
              <span style={{ fontSize: "15px", color: "#94a3b8" }}>
                by Meterline | LLM Cost Optimizer
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "rgba(16, 185, 129, 0.16)",
              border: "1px solid rgba(52, 211, 153, 0.4)",
              color: "#6ee7b7",
              padding: "10px 20px",
              borderRadius: "999px",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            {`${pct} Spend Reduction`}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <span
            style={{
              fontSize: "22px",
              color: "#94a3b8",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            Projected Annual LLM Savings
          </span>
          <span
            style={{
              fontSize: "92px",
              fontWeight: 800,
              color: "#34d399",
              lineHeight: 1.05,
            }}
          >
            {`${annualSavings}/yr`}
          </span>
          <span style={{ fontSize: "28px", color: "#cbd5e1", marginTop: "6px" }}>
            {`${baseline}/mo -> ${optimized}/mo across ${workloadCount} ${
              workloadCount === 1 ? "workload" : "workloads"
            }`}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid #1e293b",
            paddingTop: "24px",
            fontSize: "19px",
            color: "#94a3b8",
          }}
        >
          <span>Downgrade | Caching | Batch | Routing | 20% Commit</span>
          <span style={{ color: "#ffffff", fontWeight: 600 }}>
            Check your own stack -&gt;
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
