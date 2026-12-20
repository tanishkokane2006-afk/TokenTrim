import { describe, expect, it, vi } from "vitest";
import { optimizeWorkloads } from "./cost-engine";
import {
  DatabaseNotConfiguredError,
  getMemorySpendMap,
  reserveDailyLlmBudgetUsd,
  sanitizePublicReport,
} from "./db";
import { SlidingWindowRateLimiter } from "./rate-limit";
import type { PublicReportData, WorkloadLine } from "./types";

describe("rate limiter and public share URL sanitisation", () => {
  it("enforces sliding-window per-IP rate limits and resets after window expires", () => {
    const limiter = new SlidingWindowRateLimiter(3, 60_000);
    const t0 = 1_700_000_000_000;

    expect(limiter.check("1.2.3.4", t0).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", t0 + 1000).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", t0 + 2000).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", t0 + 3000).allowed).toBe(false);

    // Different IP is unaffected
    expect(limiter.check("5.6.7.8", t0 + 3000).allowed).toBe(true);

    // Original IP allowed again after 60s window
    expect(limiter.check("1.2.3.4", t0 + 61_000).allowed).toBe(true);
  });

  it("strips email, company, and role PII from public report projection", () => {
    const workloads: WorkloadLine[] = [
      {
        id: "w1",
        label: "Ticket tagger",
        provider: "openai",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 200_000,
        avgInputTokens: 700,
        avgOutputTokens: 40,
        taskType: "classification",
        qualityRequirement: "cheapest",
        repeatedPrefixPct: 40,
        waitablePct: 100,
      },
    ];
    const report = optimizeWorkloads(workloads);
    const dirtyRow = {
      slug: "abc12345xyz",
      createdAt: "2026-12-16T08:00:00.000Z",
      workloads,
      report,
      email: "cto@secretcorp.com",
      company: "SecretCorp Inc",
      role: "VP Engineering",
    } as unknown as Record<string, unknown> & PublicReportData;

    const sanitized = sanitizePublicReport(dirtyRow);
    const serialized = JSON.stringify(sanitized);

    expect(serialized).not.toContain("cto@secretcorp.com");
    expect(serialized).not.toContain("SecretCorp Inc");
    expect(serialized).not.toContain("VP Engineering");
    expect(sanitized.slug).toBe("abc12345xyz");
    expect(sanitized.report.totals.annualSavings).toBeGreaterThan(0);
  });

  it("enforces atomic daily LLM budget cap across concurrent reservations", async () => {
    const dateKey = "2099-01-01";
    getMemorySpendMap().delete(dateKey);

    const results = await Promise.all(
      Array.from({ length: 100 }, () => reserveDailyLlmBudgetUsd(0.03, 2.0, dateKey)),
    );
    const allowedCount = results.filter((r) => r.allowed).length;
    expect(allowedCount).toBe(66); // 66 * 0.03 = 1.98 <= 2.00; 67 * 0.03 = 2.01 > 2.00
    expect(getMemorySpendMap().get(dateKey)).toBeLessThanOrEqual(2.0);
  });

  it("fails loudly in production when DATABASE_URL is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("ALLOW_IN_MEMORY_DB", "");
    try {
      await expect(reserveDailyLlmBudgetUsd(0.03, 2.0, "2099-01-02")).rejects.toThrow(
        DatabaseNotConfiguredError,
      );
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
