import { Pool } from "pg";
import { SlidingWindowRateLimiter, type RateLimitResult } from "./rate-limit";
import type {
  OptimizationReport,
  PublicReportData,
  SpendBand,
  WorkloadLine,
} from "./types";

declare global {
  var __tokentrimPgPool: Pool | undefined;
  var __tokentrimSchemaReady: Promise<void> | undefined;
  var __tokentrimMemoryReports: Map<string, PublicReportData> | undefined;
  var __tokentrimMemorySpend: Map<string, number> | undefined;
  var __tokentrimMemoryRateLimiter: SlidingWindowRateLimiter | undefined;
}

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "DATABASE_URL is missing in production. Configure Supabase or Neon Postgres before serving traffic.",
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

function getCleanDatabaseUrl(): string {
  let raw = process.env.DATABASE_URL?.trim() ?? "";
  if (!raw) return "";
  raw = raw.replace(/^DATABASE_URL=/i, "").trim();
  raw = raw.replace(/^psql\s+/i, "").trim();
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  return raw;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getCleanDatabaseUrl());
}

export function isInMemoryFallbackAllowed(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.ALLOW_IN_MEMORY_DB === "true"
  );
}

function getPoolOrThrow(): Pool | null {
  const connectionString = getCleanDatabaseUrl();
  if (!connectionString) {
    if (!isInMemoryFallbackAllowed()) {
      throw new DatabaseNotConfiguredError();
    }
    return null;
  }

  if (!globalThis.__tokentrimPgPool) {
    globalThis.__tokentrimPgPool = new Pool({
      connectionString,
      max: 5,
      ssl:
        connectionString.includes("localhost") ||
        connectionString.includes("127.0.0.1")
          ? false
          : { rejectUnauthorized: false },
    });
  }
  return globalThis.__tokentrimPgPool;
}

async function ensureSchema(pool: Pool): Promise<void> {
  if (!globalThis.__tokentrimSchemaReady) {
    globalThis.__tokentrimSchemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS reports (
          id BIGSERIAL PRIMARY KEY,
          slug TEXT UNIQUE NOT NULL,
          workloads_json JSONB NOT NULL,
          report_json JSONB NOT NULL,
          baseline_monthly_usd NUMERIC(12, 4) NOT NULL,
          optimized_monthly_usd NUMERIC(12, 4) NOT NULL,
          annual_savings_usd NUMERIC(12, 4) NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_reports_slug ON reports (slug);

        CREATE TABLE IF NOT EXISTS leads (
          id BIGSERIAL PRIMARY KEY,
          report_slug TEXT NOT NULL REFERENCES reports (slug) ON DELETE CASCADE,
          email TEXT NOT NULL,
          company TEXT,
          role TEXT,
          monthly_spend_band TEXT,
          notify_price_drops BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_leads_email ON leads (email);

        CREATE TABLE IF NOT EXISTS daily_llm_spend (
          spend_date TEXT PRIMARY KEY,
          spent_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
          request_count INTEGER NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS rate_limits (
          rate_key TEXT PRIMARY KEY,
          window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          request_count INTEGER NOT NULL DEFAULT 0
        );
      `);
    })();
  }
  await globalThis.__tokentrimSchemaReady;
}

function getMemoryReports(): Map<string, PublicReportData> {
  if (!globalThis.__tokentrimMemoryReports) {
    globalThis.__tokentrimMemoryReports = new Map();
  }
  return globalThis.__tokentrimMemoryReports;
}

export function getMemorySpendMap(): Map<string, number> {
  if (!globalThis.__tokentrimMemorySpend) {
    globalThis.__tokentrimMemorySpend = new Map();
  }
  return globalThis.__tokentrimMemorySpend;
}

function getMemoryRateLimiter(): SlidingWindowRateLimiter {
  if (!globalThis.__tokentrimMemoryRateLimiter) {
    globalThis.__tokentrimMemoryRateLimiter = new SlidingWindowRateLimiter(10, 60_000);
  }
  return globalThis.__tokentrimMemoryRateLimiter;
}

export function getTodayUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Distributed DB-backed rate limiter when Postgres is configured;
 * falls back to in-memory sliding window only in local/non-production mode.
 */
export async function checkRateLimit(
  rateKey: string,
  maxRequests = 10,
  windowMs = 60_000,
): Promise<RateLimitResult> {
  const pool = getPoolOrThrow();
  if (!pool) {
    return getMemoryRateLimiter().check(rateKey);
  }

  await ensureSchema(pool);
  const res = await pool.query<{ request_count: number; window_start: Date }>(
    `INSERT INTO rate_limits (rate_key, window_start, request_count)
     VALUES ($1, NOW(), 1)
     ON CONFLICT (rate_key)
     DO UPDATE SET
       window_start = CASE
         WHEN rate_limits.window_start <= NOW() - ($2 * INTERVAL '1 millisecond') THEN NOW()
         ELSE rate_limits.window_start
       END,
       request_count = CASE
         WHEN rate_limits.window_start <= NOW() - ($2 * INTERVAL '1 millisecond') THEN 1
         ELSE rate_limits.request_count + 1
       END
     RETURNING request_count, window_start`,
    [rateKey, windowMs],
  );

  const row = res.rows[0]!;
  const count = Number(row.request_count);
  const resetAtMs = new Date(row.window_start).getTime() + windowMs;
  return {
    allowed: count <= maxRequests,
    remaining: Math.max(0, maxRequests - count),
    resetAtMs,
  };
}

export async function getDailyLlmSpendUsd(dateKey = getTodayUtcDateKey()): Promise<number> {
  const pool = getPoolOrThrow();
  if (!pool) {
    return getMemorySpendMap().get(dateKey) ?? 0;
  }
  await ensureSchema(pool);
  const res = await pool.query<{ spent_usd: string }>(
    "SELECT spent_usd FROM daily_llm_spend WHERE spend_date = $1",
    [dateKey],
  );
  if (res.rows.length === 0) return 0;
  return Number(res.rows[0]!.spent_usd);
}

/**
 * Atomically reserves worst-case budget BEFORE calling the LLM using a single conditional
 * UPDATE ... WHERE spent_usd + $2 <= $3 so concurrent requests cannot race past the daily cap.
 */
export async function reserveDailyLlmBudgetUsd(
  reserveUsd: number,
  capUsd: number,
  dateKey = getTodayUtcDateKey(),
): Promise<{ allowed: boolean; spentAfterUsd: number }> {
  const safeReserve = Math.max(0, reserveUsd);
  const pool = getPoolOrThrow();

  if (!pool) {
    const map = getMemorySpendMap();
    const current = map.get(dateKey) ?? 0;
    if (current + safeReserve > capUsd + 1e-9) {
      return { allowed: false, spentAfterUsd: current };
    }
    const next = current + safeReserve;
    map.set(dateKey, next);
    return { allowed: true, spentAfterUsd: next };
  }

  await ensureSchema(pool);
  await pool.query(
    `INSERT INTO daily_llm_spend (spend_date, spent_usd, request_count, updated_at)
     VALUES ($1, 0, 0, NOW())
     ON CONFLICT (spend_date) DO NOTHING`,
    [dateKey],
  );

  const updateRes = await pool.query<{ spent_usd: string }>(
    `UPDATE daily_llm_spend
     SET spent_usd = spent_usd + $2,
         request_count = request_count + 1,
         updated_at = NOW()
     WHERE spend_date = $1
       AND spent_usd + $2 <= $3
     RETURNING spent_usd`,
    [dateKey, safeReserve, capUsd],
  );

  if (updateRes.rows.length === 0) {
    const current = await getDailyLlmSpendUsd(dateKey);
    return { allowed: false, spentAfterUsd: current };
  }

  return {
    allowed: true,
    spentAfterUsd: Number(updateRes.rows[0]!.spent_usd),
  };
}

/**
 * Reconciles a prior worst-case reservation with actual measured cost so unused reserved
 * cents are credited back without violating the cap.
 */
export async function reconcileDailyLlmBudgetUsd(
  reservedUsd: number,
  actualUsd: number,
  dateKey = getTodayUtcDateKey(),
): Promise<void> {
  const delta = actualUsd - reservedUsd;
  if (Math.abs(delta) < 1e-6) return;

  const pool = getPoolOrThrow();
  if (!pool) {
    const map = getMemorySpendMap();
    const current = map.get(dateKey) ?? 0;
    map.set(dateKey, Math.max(0, current + delta));
    return;
  }

  await ensureSchema(pool);
  await pool.query(
    `UPDATE daily_llm_spend
     SET spent_usd = GREATEST(0, spent_usd + $2),
         updated_at = NOW()
     WHERE spend_date = $1`,
    [dateKey, delta],
  );
}

export interface SaveReportAndLeadInput {
  slug: string;
  workloads: WorkloadLine[];
  report: OptimizationReport;
  email: string;
  company: string;
  role: string;
  monthlySpendBand?: SpendBand;
  notifyPriceDrops: boolean;
}

export async function saveReportAndLead(
  input: SaveReportAndLeadInput,
): Promise<{ storage: "postgres" | "memory" }> {
  const pool = getPoolOrThrow();
  const createdAt = new Date().toISOString();

  if (!pool) {
    getMemoryReports().set(input.slug, {
      slug: input.slug,
      createdAt,
      workloads: input.workloads,
      report: input.report,
    });
    return { storage: "memory" };
  }

  await ensureSchema(pool);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `INSERT INTO reports (
        slug, workloads_json, report_json,
        baseline_monthly_usd, optimized_monthly_usd, annual_savings_usd
      ) VALUES ($1, $2::jsonb, $3::jsonb, $4, $5, $6)`,
      [
        input.slug,
        JSON.stringify(input.workloads),
        JSON.stringify(input.report),
        input.report.totals.baselineCost,
        input.report.totals.finalCost,
        input.report.totals.annualSavings,
      ],
    );

    await client.query(
      `INSERT INTO leads (
        report_slug, email, company, role, monthly_spend_band, notify_price_drops
      ) VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        input.slug,
        input.email,
        input.company || null,
        input.role || null,
        input.monthlySpendBand ?? null,
        input.notifyPriceDrops,
      ],
    );

    await client.query("COMMIT");
    return { storage: "postgres" };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Fetches ONLY public-safe report fields by slug.
 * Never joins or returns email, company, role, or lead metadata.
 */
export async function getPublicReportBySlug(
  slug: string,
): Promise<PublicReportData | null> {
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(slug)) {
    return null;
  }

  const pool = getPoolOrThrow();
  if (!pool) {
    return getMemoryReports().get(slug) ?? null;
  }

  await ensureSchema(pool);
  const res = await pool.query<{
    slug: string;
    workloads_json: WorkloadLine[];
    report_json: OptimizationReport;
    created_at: Date;
  }>(
    `SELECT slug, workloads_json, report_json, created_at
     FROM reports
     WHERE slug = $1
     LIMIT 1`,
    [slug],
  );

  if (res.rows.length === 0) return null;
  const row = res.rows[0]!;
  return sanitizePublicReport({
    slug: row.slug,
    createdAt: new Date(row.created_at).toISOString(),
    workloads: row.workloads_json,
    report: row.report_json,
  });
}

/**
 * Defensive allowlist projection so PII (email, company, role) can never leak
 * into public RSC payloads or OG image routes even if extra keys exist.
 */
export function sanitizePublicReport(
  raw: Record<string, unknown> & PublicReportData,
): PublicReportData {
  return {
    slug: String(raw.slug),
    createdAt: String(raw.createdAt),
    workloads: raw.workloads,
    report: raw.report,
  };
}
