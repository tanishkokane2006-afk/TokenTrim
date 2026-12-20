"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { LeverBreakdown } from "@/lib/types";

interface SavingsChartProps {
  totals: LeverBreakdown;
}

const fmtCurrency = (value: number) =>
  value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value >= 100 ? 0 : 2,
  });

export function SavingsChart({ totals }: SavingsChartProps) {
  const chartData = [
    {
      name: "Model Downgrade",
      shortName: "Downgrade",
      savings: Number(totals.downgradeSavings.toFixed(2)),
      fill: "#0f766e",
    },
    {
      name: "Prompt Caching",
      shortName: "Caching",
      savings: Number(totals.cachingSavings.toFixed(2)),
      fill: "#0284c7",
    },
    {
      name: "24h Batch API",
      shortName: "Batch",
      savings: Number(totals.batchSavings.toFixed(2)),
      fill: "#4f46e5",
    },
    {
      name: "Difficulty Routing",
      shortName: "Routing",
      savings: Number(totals.routingSavings.toFixed(2)),
      fill: "#7c3aed",
    },
    {
      name: "20% Commit",
      shortName: "Commit",
      savings: Number(totals.commitSavings.toFixed(2)),
      fill: "#059669",
    },
  ];

  return (
    <div className="w-full">
      <div
        className="h-64 w-full"
        role="img"
        aria-label="Bar chart showing monthly savings contribution by optimization lever"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{ top: 12, right: 16, left: 4, bottom: 8 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="shortName"
              tick={{ fill: "#334155", fontSize: 12, fontWeight: 500 }}
              axisLine={{ stroke: "#cbd5e1" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#475569", fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val: number) =>
                val >= 1000 ? `$${(val / 1000).toFixed(1)}k` : `$${val}`
              }
            />
            <Tooltip
              formatter={(value: number) => [fmtCurrency(value), "Monthly Savings"]}
              contentStyle={{
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                color: "#0f172a",
                fontSize: "13px",
              }}
            />
            <Bar dataKey="savings" radius={[6, 6, 0, 0]} maxBarSize={56}>
              {chartData.map((entry) => (
                <Cell key={entry.shortName} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Accessible text & tabular alternative for screen readers */}
      <table className="sr-only">
        <caption>Monthly savings contribution per optimization lever</caption>
        <thead>
          <tr>
            <th scope="col">Optimization Lever</th>
            <th scope="col">Monthly Savings (USD)</th>
          </tr>
        </thead>
        <tbody>
          {chartData.map((row) => (
            <tr key={row.name}>
              <td>{row.name}</td>
              <td>{fmtCurrency(row.savings)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
